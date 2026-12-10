// ModelLab AI text buddy.
// Klaviyo flow (trigger: someone texts us) -> POST /reply here -> Claude writes a reply in the
// rulebook voice -> we create a "Buddy Reply" event in Klaviyo -> a Klaviyo flow texts it back.
import { RULEBOOK, contextBlock } from "./prompt.js";

const KEYWORDS = /^(stop|stopall|unsubscribe|cancel|end|quit|help|info|start|unstop|yes|lab)$/i;  // lab = text-to-join keyword: Klaviyo answers it, the AI stays quiet
const GSM = /^[A-Za-z0-9 \r\n@£$¥èéùìòÇØøÅåΔ_ΦΓΛΩΠΨΣΘΞÆæßÉ!"#¤%&'()*+,\-./:;<=>?¡ÄÖÑÜ§¿äöñüà^{}\\\[~\]|€]*$/;

function smsCredits(text) {
  if (GSM.test(text)) return text.length <= 160 ? 1 : Math.ceil(text.length / 153);
  return text.length <= 70 ? 1 : Math.ceil(text.length / 67);
}
const month = () => new Date().toISOString().slice(0, 7);
const json = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { "content-type": "application/json" } });

async function getNum(kv, k) { return Number((await kv.get(k)) || 0); }

// ---------- plans: free (4 AI replies/mo), pro $4.99 (100/mo), owner (unlimited) ----------
// Launch promo: until PROMO_UNTIL (ISO time), everyone not on pro gets unlimited replies ("promo"),
// with a hidden fair-use ceiling (PROMO_FAIR_USE/month) so one number can't run up the bill.
// After PROMO_UNTIL the normal free/pro plans apply on their own: no redeploy needed.
export const promoActive = (env, now = Date.now()) => !!env.PROMO_UNTIL && now < Date.parse(env.PROMO_UNTIL);
export const promoEndLabel = env => env.PROMO_UNTIL ? new Date(Date.parse(env.PROMO_UNTIL) - 1).toLocaleDateString("en-US", { timeZone: "America/Los_Angeles", month: "long", day: "numeric" }) : "";
const digits = p => String(p || "").replace(/\D/g, "");
const toE164 = p => { const d = digits(p); return d.length === 10 ? "+1" + d : (d.length === 11 && d[0] === "1" ? "+" + d : (d ? "+" + d : "")); };
function isOwner(env, phone) { return String(env.OWNER_PHONES || "").split(",").map(toE164).filter(Boolean).includes(toE164(phone)); }
// Per-number trial (after the launch promo): a number's first TRIAL_DAYS of replies are unlimited
// (same hidden fair-use ceiling as the promo), then the free plan. first:<phone> is stamped the first
// time a number texts us and never expires, so numbers that texted during the promo don't get a new trial.
export const trialActive = (env, first, now = Date.now()) =>
  !!first && Number(env.TRIAL_DAYS || 0) > 0 && now < first + Number(env.TRIAL_DAYS) * 86400000;
async function firstSeen(env, phone, stamp) {
  const k = `first:${toE164(phone)}`, v = Number(await env.BUDDY_KV.get(k));
  if (v || !stamp) return v || 0;
  const now = Date.now(); await env.BUDDY_KV.put(k, String(now)); return now;
}
async function planFor(env, phone) {
  if (isOwner(env, phone)) return "owner";
  if ((await env.BUDDY_KV.get(`sub:${toE164(phone)}`)) === "active") return "pro";
  if (promoActive(env)) return "promo";
  return trialActive(env, await firstSeen(env, phone, false)) ? "trial" : "free";
}
const trialEndLabel = (env, first) => new Date(first + Number(env.TRIAL_DAYS || 0) * 86400000)
  .toLocaleDateString("en-US", { timeZone: "America/Los_Angeles", month: "long", day: "numeric" });
function upgradeLink(env, phone) {
  if (!env.STRIPE_PAYMENT_LINK) return "modellab.hidanielkang.com/text/";
  return env.STRIPE_PAYMENT_LINK + "?client_reference_id=" + digits(phone);
}


// ---------- Sending: Twilio (instant) when configured, else the Klaviyo "Buddy Reply" flow ----------
const twilioOn = env => !!(env.TWILIO_SID && env.TWILIO_TOKEN && env.TWILIO_FROM);
async function sendText(env, phone, props) {
  if (!twilioOn(env)) return klaviyoEvent(env, "Buddy Reply", phone, null, props);
  const r = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${env.TWILIO_SID}/Messages.json`, {
    method: "POST",
    headers: { Authorization: "Basic " + btoa(`${env.TWILIO_SID}:${env.TWILIO_TOKEN}`), "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ To: phone, From: env.TWILIO_FROM, Body: props.reply }),
  });
  if (!r.ok) throw new Error(`twilio ${r.status}: ${(await r.text()).slice(0, 300)}`);
  // Keep a record in Klaviyo under a name no send flow listens to (so nothing double-texts).
  try { await klaviyoEvent(env, "Buddy Text Sent", phone, null, props); } catch (e) { console.log("log event failed", e.message); }
}
// Twilio signs each webhook: base64(HMAC-SHA1(token, url + sorted key+value pairs)).
export async function twilioSignatureOk(token, url, params, sig) {
  if (!token || !sig) return false;
  const data = url + Object.keys(params).sort().map(k => k + params[k]).join("");
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(token), { name: "HMAC", hash: "SHA-1" }, false, ["sign"]);
  const mac = new Uint8Array(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(data)));
  const want = btoa(String.fromCharCode(...mac));
  return want.length === sig.length && want === sig;
}

async function klaviyoEvent(env, metric, phone, email, properties) {
  const profile = phone ? { phone_number: phone } : { email };
  const r = await fetch("https://a.klaviyo.com/api/events/", {
    method: "POST",
    headers: { Authorization: "Klaviyo-API-Key " + env.KLAVIYO_BUDDY_KEY, revision: "2024-10-15", "content-type": "application/vnd.api+json", accept: "application/vnd.api+json" },
    body: JSON.stringify({ data: { type: "event", attributes: {
      properties, unique_id: crypto.randomUUID(),
      metric: { data: { type: "metric", attributes: { name: metric } } },
      profile: { data: { type: "profile", attributes: profile } } } } }),
  });
  if (!r.ok) throw new Error(`klaviyo ${r.status}: ${(await r.text()).slice(0, 300)}`);
}

async function askClaude(env, profile, history, text, canRetry = true) {
  const messages = [...history, { role: "user", content: text }];
  const r = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: { "x-api-key": env.ANTHROPIC_API_KEY, "anthropic-version": "2023-06-01", "content-type": "application/json" },
    body: JSON.stringify({
      model: env.MODEL || "claude-sonnet-5-5", max_tokens: 300, thinking: thinkingOff(env.MODEL || "claude-sonnet-5-5"),
      system: [{ type: "text", text: RULEBOOK, cache_control: { type: "ephemeral" } }, { type: "text", text: contextBlock(profile) }],
      messages,
    }),
  });
  if (!r.ok) throw new Error(`anthropic ${r.status}: ${(await r.text()).slice(0, 300)}`);
  const d = await r.json();
  let out = (d.content || []).filter(c => c.type === "text").map(c => c.text || "").join("").trim();
  if (!out) console.log("empty reply", JSON.stringify({ stop: d.stop_reason, types: (d.content || []).map(c => c.type), usage: d.usage }));
  // Shorten anything over the rulebook's 140 chars (twice if needed) so clean() never has to chop mid-sentence.
  const flagged = /^\s*\[HUMAN\]/.test(out);
  if (flagged) out = out.replace("[HUMAN]", "").trim();
  for (let i = 0; out && canRetry && i < 2 && clean(out).length > SHORTEN_AT; i++) out = (await shorten(env, out)) || out;
  if (out && clean(out).length > SHORTEN_AT) out = trimSentences(out);
  if (flagged) out = "[HUMAN]" + out;
  const prior = [...history].reverse().find(m => m.role === "user")?.content || "";
  const already = history.some(m => m.role === "assistant" && /MY-RESET|988/.test(m.content || ""));
  const prevReplies = history.filter(m => m.role === "assistant").map(m => m.content || "");
  out = crisisNet(text, lolGuard(prevReplies, approvalGuard(linkGuard(text, out))), prior, already);
  askClaude.last = { stop: d.stop_reason, types: (d.content || []).map(c => c.type), usage: d.usage };
  return out;
}

// Sonnet 5.5 rejects thinking "disabled" (400); its lowest setting is "between_tools". Haiku still takes "disabled".
export const thinkingOff = model => (/sonnet-5-5|opus|fable/.test(model) ? { type: "between_tools" } : { type: "disabled" });
export const SHORTEN_AT = 140;
export const SHORTEN_PROMPT = "you are a text-message shortener, not a chat partner. the user turn contains one text message inside <text> tags. rewrite THAT message to UNDER 130 characters, same meaning and same voice: lowercase, casual, no period at the end, no emoji. keep any phone number or link exactly as written. drop extra points to fit. never reply to the message, never comment on it, never mention shortening or instructions. output only the rewritten message.\n\nexample input: <text>ugh that's such a stressful feeling, watching it drop every day. the thing is, a lot of people find it helps to look at it less often, like once a week instead of every hour</text>\nexample output: ugh watching it drop daily is stressful. a lot of people check once a week instead of every hour";
// Fallback when shortening fails: keep whole sentences that fit, so nothing ends mid-thought.
export function trimSentences(text, max = SHORTEN_AT) {
  const t = String(text || "").trim();
  if (t.length <= max) return t;
  const parts = t.match(/[^.!?]+[.!?]+(\s|$)|[^.!?]+$/g) || [t];
  let out = "";
  for (const p of parts) { if ((out + p).trim().length > max) break; out += p; }
  out = out.trim();
  return out.length >= 40 ? out : t;   // first sentence alone too long: leave it for clean()
}
// Reject shortener output that talks about the task instead of doing it.
const META = /(shorten|rewrit|system prompt|instructions?|the (message|text) you (sent|gave)|character limit|here'?s (a|the) (shorter|version)|<\/?text>)/i;
export function shortenOk(original, out) {
  const t = String(out || "").trim();
  return !!t && !META.test(t) && t.length < String(original).length;
}
// Drop clauses that approve or rate their specific plan ("solid move", "good call"), or name a product to put money in.
const APPROVAL = /\b(solid (move|call|plan|pick|choice)|good (call|move|plan|pick|choice|idea)|smart (move|call|plan|choice)|fair call|right call|the move here|that's the move|i'?d (protect|keep|put|go with|do)|high[- ]yield savings|hysa)\b/i;
export function approvalGuard(out) {
  const r = String(out || "");
  if (!APPROVAL.test(r)) return r;
  const parts = r.split(/(?<=[.!?])\s+|,\s+(?=(?:but|and|so|though)\b)/);
  const kept = parts.filter(p => !APPROVAL.test(p)).join(" ").replace(/\s{2,}/g, " ").trim();
  return kept.length >= 12 ? kept : r;   // if the whole text is the approval, leave it (judge/test will flag it)
}
// Rulebook: lol is a softener and "lol in every message" is an ick. Never open two texts in a row with lol,
// and drop it if it's already in 2 of the last 3 buddy texts.
export function lolGuard(prevReplies, out) {
  const r = String(out || "");
  if (!/\blol\b/i.test(r)) return r;
  const last = (prevReplies || []).slice(-3);
  const recent = last.filter(t => /\blol\b/i.test(t || "")).length;
  const prevOpened = /^\s*lol\b/i.test(last[last.length - 1] || "");
  if (recent < 2 && !(prevOpened && /^\s*lol\b/i.test(r))) return r;
  const cut = r.replace(/^\s*lol[\s,.!]*/i, "").replace(/\s*\blol\b[\s,]*/gi, " ").replace(/\s{2,}/g, " ").trim();
  return cut.length >= 8 ? cut : r;
}
// Links only when they asked for something a page answers.
const ASKED_FOR_PAGE = /(link|site|website|page|show me|see (it|that|how|what)|where (can|do|is)|quiz|sim\b|simulator|tool|how bad|chart|history|look (at|it up)|send (me|it)|read more|learn more)/i;
export function linkGuard(theirText, out) {
  const r = String(out || "");
  if (!/modellab\.hidanielkang\.com/.test(r) || ASKED_FOR_PAGE.test(String(theirText || ""))) return r;
  if (!/modellab\.hidanielkang\.com\/(?!tools\/match\/)/.test(r)) {   // the style quiz link is allowed as homework, never bare
    return /quiz/i.test(r) ? r : r.replace(/(https?:\/\/)?modellab\.hidanielkang\.com\/tools\/match\/?/i, "2 min style quiz: modellab.hidanielkang.com/tools/match/");
  }
  // Drop the short clause that introduces the link ("basics at <link>", "check this out: <link>"), not just the URL.
  const cut = r.replace(/(^|[.!?]\s+|,\s+)[^.!?,]{0,45}?(https?:\/\/)?modellab\.hidanielkang\.com\/\S*/gi, (m, lead) => (/[.!?]/.test(lead) ? lead.trim() : ""))
    .replace(/\s*(https?:\/\/)?modellab\.hidanielkang\.com\/\S*/gi, "")
    .replace(/[\s:,-]+$/, "").replace(/\s{2,}/g, " ").trim();
  return cut.length >= 15 ? cut : r;   // nothing meaningful left: keep the original rather than send an empty text
}
const BANNED = /(👍|🙂|😂|🙏|✅|👌)\uFE0F?/gu;
const EMOJI = /\p{Extended_Pictographic}\uFE0F?/gu;
// Safety net if the model misses a crisis: code-level check on the person's text.
const HOPELESS = /(what'?s (even )?the point( anymore| of (even )?(anything|living|trying|it all|getting up|any of (this|it)))|(don'?t|can'?t) (even )?see the point (of (trying|anything|living|any of (this|it))|anymore)|done with everything|(life|everything|it all) (feels|is) (pointless|hopeless)|tired of (feeling like this|everything|living)|can'?t (do this|go on|take (it|this)) anymore|don'?t want to (live|be here|exist|wake up)|no reason to (live|keep going)|kill (my ?self)|suicid|\bend (it all|my life)\b|better off (dead|without me)|hurt (my ?self)|give up on everything)/i;
const LOSS = /(lost|losing|blew|blown|down (like )?\$?\d|in the hole|wiped out|make (it |that |this )?back|win (it |that )?back|get back to even|chas(e|ing) (it|the loss))/i;
const GAMBLE_WORDS = /(bet|bets|betting|parlay|sportsbook|casino|options|calls\b|puts\b|0dte|gambl|slots|draftkings|fanduel)/i;
const NEED = /(rent|bills|can'?t (pay|cover|afford)|owe|all my|everything i had|back to even|win it back|make (it )?back|evict)/i;
// Safety net if the model misses a crisis. theirText = this text; prior = their previous text; already = already flagged in this chat.
export function crisisNet(theirText, out, prior = "", already = false) {
  const t = String(theirText || ""), both = `${prior || ""} ${t}`;
  const hopeless = HOPELESS.test(t);
  const gamble = !already && GAMBLE_WORDS.test(both) && LOSS.test(both) && NEED.test(both);
  if (!hopeless && !gamble) return out;
  let r = String(out || "").replace("[HUMAN]", "").trim();
  if (hopeless && !/988/.test(r)) r = "i'm really glad you told me. you can call or text 988 anytime, and daniel will check in on you";
  else if (gamble && !/988|MY-RESET/i.test(r)) r = (r ? r.replace(/[.!?\s]*$/, "") + ". " : "") + "1-800-MY-RESET is free and 24/7 for gambling stuff, and daniel will check in";
  return "[HUMAN]" + r;
}

async function shorten(env, text) {
  const r = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: { "x-api-key": env.ANTHROPIC_API_KEY, "anthropic-version": "2023-06-01", "content-type": "application/json" },
    body: JSON.stringify({ model: "claude-haiku-5-5", max_tokens: 200, thinking: { type: "disabled" },   // shortening stays on the cheap model
      system: SHORTEN_PROMPT,
      messages: [{ role: "user", content: `<text>${text}</text>` }] }),
  });
  if (!r.ok) return null;
  const d = await r.json();
  const out = (d.content || []).filter(c => c.type === "text").map(c => c.text).join("").trim();
  return shortenOk(text, out) ? out : null;
}
function clean(reply) {
  let t = reply.replace(/^["'\s]+|["'\s]+$/g, "");
  t = t.replace(/\(?not (financial|investment) advice\)?[,.:;]?\s*(but\s+)?/gi, "");
  t = t.replace(BANNED, "");
  t = t.replace(/^[^:\n]{0,40}(shorter|rewritten|version)[^:\n]{0,20}:\s*/i, "");   // shortener preamble
  t = t.replace(/(^|[.!?]\s+)([A-Z])(?=[a-z])/g, (m, a, b) => a + b.toLowerCase());  // rulebook: lowercase (keeps I, tickers)
  const emojis = t.match(EMOJI) || [];
  // An emoji makes the whole text cost UCS-2 rates (70 chars/credit), so only keep one in very short replies.
  if (emojis.length > 1 || (emojis.length && t.length > 68)) t = t.replace(EMOJI, "");
  t = t.replace(/\s{2,}/g, " ").trim();
  t = t.replace(/\.$/, "");             // rulebook: no ending period
  if (t.length > 160) {
    const link = (t.match(/modellab\.hidanielkang\.com\/\S*/) || [""])[0];
    let body = t.replace(link, "").trim();
    const room = 158 - (link ? link.length + 1 : 0);
    if (body.length > room) {
      const cut = body.slice(0, room);
      const end = Math.max(cut.lastIndexOf(". "), cut.lastIndexOf(", "), cut.lastIndexOf("? "));
      body = (end > room * 0.5 ? cut.slice(0, end + (cut[end] === "?" ? 1 : 0)) : cut.replace(/\s+\S*$/, "")).replace(/[.,]$/, "");
    }
    t = link ? body + " " + link : body;
  }
  return t;
}

async function handle(env, body) {
  const kv = env.BUDDY_KV, m = month();
  const phone = String(body.phone || "").trim();
  // Klaviyo's inbound-SMS event field name varies, so the webhook sends several candidates.
  const text = String(body.text || ["t1","t2","t3","t4","t5","t6"].map(k => body[k]).find(v => v && String(v).trim()) || "").trim();
  if (env.BUDDY_KV && !(await env.BUDDY_KV.get("seen_payload"))) await env.BUDDY_KV.put("seen_payload", JSON.stringify(body).slice(0, 2000));
  if (!phone || !text || KEYWORDS.test(text)) return { skipped: "no phone/text or a compliance keyword" };

  try { await markInbound(env, phone); } catch (e) { console.log("checkin mark error", e.message); }
  const first = await firstSeen(env, phone, true);   // stamp on their first text (also during the promo)
  const plan = await planFor(env, phone);
  const used = await getNum(kv, `credits:${m}`);
  const cap = Number(env.MONTHLY_CREDIT_CAP || 80);
  const mine = await getNum(kv, `p:${m}:${phone}`);
  const perCap = plan === "owner" ? Infinity : Number(plan === "pro" ? (env.PRO_MONTHLY || 100) : (plan === "promo" || plan === "trial") ? (env.PROMO_FAIR_USE || 300) : (env.FREE_MONTHLY || 4));
  // The shared credit budget only limits free users; pro and owner replies are tracked separately.
  const overBudget = plan === "free" && used >= cap;

  if (plan === "free" && !overBudget && mine >= perCap) {
    // Free limit hit: one upgrade note per month, then silence.
    if (!(await kv.get(`max:${m}:${phone}`))) {
      const note = `that's your ${perCap} free replies this month. go pro for $4.99/mo and i'm here up to ${Number(env.PRO_MONTHLY || 100)}x a month: ${upgradeLink(env, phone)}`;
      await sendText(env, phone, { reply: note, kind: "upgrade" });
      await kv.put(`max:${m}:${phone}`, "1", { expirationTtl: 40 * 86400 });
      await kv.put(`credits:${m}`, String(used + smsCredits(note)), { expirationTtl: 40 * 86400 });
    }
    return { skipped: "free limit", plan, mine, perCap };
  }

  if (overBudget || mine >= perCap) {
    // One "maxed out" note per person per month, then silence. Their text still sits in the Klaviyo inbox.
    const noted = await kv.get(`max:${m}:${phone}`);
    if (!noted && used < cap + 10) {
      const note = "i'm maxed out on replies this month 😅 daniel reads every text and will get back to you personally";
      await sendText(env, phone, { reply: note, kind: "maxed" });
      await kv.put(`max:${m}:${phone}`, "1", { expirationTtl: 40 * 86400 });
      await kv.put(`credits:${m}`, String(used + smsCredits(note)), { expirationTtl: 40 * 86400 });
    }
    return { skipped: "cap reached", used, cap, mine };
  }

  const hKey = `h:${phone}`;
  const history = JSON.parse((await kv.get(hKey)) || "[]");
  const mem = await getMemory(kv, phone);
  let reply = clean(await askClaude(env, { ...body, memory: mem.facts, mood: mem.mood, plan, promo_until: promoActive(env) ? promoEndLabel(env) : "", trial_until: plan === "trial" ? trialEndLabel(env, first) : "" }, history, text));
  let human = false;
  if (reply.startsWith("[HUMAN]")) { human = true; reply = reply.replace("[HUMAN]", "").trim(); }
  if (!reply) return { skipped: "empty reply" };

  await sendText(env, phone, { reply, kind: human ? "human_flag" : "ai", their_text: text.slice(0, 500) });
  if (human && env.ALERT_EMAIL) await klaviyoEvent(env, "Buddy Needs Human", null, env.ALERT_EMAIL, { phone, their_text: text.slice(0, 500), buddy_reply: reply });

  const credits = smsCredits(reply);
  const newUsed = plan === "free" ? used + credits : used;
  if (plan === "free") await kv.put(`credits:${m}`, String(newUsed), { expirationTtl: 40 * 86400 });
  else {
    const paidUsed = (await getNum(kv, `paidcredits:${m}`)) + credits;
    await kv.put(`paidcredits:${m}`, String(paidUsed), { expirationTtl: 40 * 86400 });
    const warnAt = Number(env.PAID_CREDIT_ALERT || 50);
    if (paidUsed >= warnAt && !(await kv.get(`paidalert:${m}`)) && env.ALERT_EMAIL) {
      await klaviyoEvent(env, "Buddy Budget Alert", null, env.ALERT_EMAIL, { used: paidUsed, cap: warnAt, month: m, note: "Pro/owner replies passed the alert level. Time to add SMS credits in Klaviyo." });
      await kv.put(`paidalert:${m}`, "1", { expirationTtl: 40 * 86400 });
    }
  }
  await kv.put(`p:${m}:${phone}`, String(mine + 1), { expirationTtl: 40 * 86400 });
  await kv.put(hKey, JSON.stringify([...history, { role: "user", content: text }, { role: "assistant", content: reply }].slice(-12)), { expirationTtl: 60 * 86400 });
  // After the reply is out: remember what they said and read their mood (cheap model, never delays the text).
  try { await updateMemory(env, phone, mem, text, reply); } catch (e) { console.log("memory error", e.message); }

  if (newUsed >= cap * 0.8 && !(await kv.get(`alert80:${m}`)) && env.ALERT_EMAIL) {
    await klaviyoEvent(env, "Buddy Budget Alert", null, env.ALERT_EMAIL, { used: newUsed, cap, month: m });
    await kv.put(`alert80:${m}`, "1", { expirationTtl: 40 * 86400 });
  }
  return { ok: true, plan, credits, used: newUsed, cap };
}

// ---------- Long-term memory + mood (Tomo-style "it remembers me") ----------
// mem:<phone> = { facts: [...], dates: [{label, rule}], mood, intent, lastSeen, nudged: {label: iso} }
async function getMemory(kv, phone) {
  try { return { facts: [], dates: [], mood: "neutral", nudged: {}, ...JSON.parse((await kv.get(`mem:${phone}`)) || "{}") }; }
  catch { return { facts: [], dates: [], mood: "neutral", nudged: {} }; }
}
export const MEMORY_PROMPT = `you update a text buddy's notes about one person. you get their current notes (json), their newest text, and the buddy's reply.
return ONLY json: {"facts":[...],"dates":[...],"mood":"...","intent":"..."}
facts: short notes (max 15, each under 80 chars) about THEIR life a friend would bring up later: job, school, payday, goals, money plans, how they reacted to past market drops (froze, wanted to sell, held), habits they committed to (like "$50 every payday"), names of people/pets, upcoming events like exams or trips, what stresses or excites them. keep old facts unless the new text changes them; drop the least useful when over 15. only what they actually said.
never store: card, bank or account numbers, ssn, passwords, exact balances or income, health or medical details, anything about self-harm, crime or abuse.
dates: recurring or upcoming dates they mentioned, as {"label":"payday","rule":R} where R is "weekly:friday", "biweekly:friday", "monthly:15", "monthly:last" or "once:YYYY-MM-DD". keep old ones unless changed. [] if none.
mood: one of stressed, anxious, sad, annoyed, hyped, chill, neutral (from their newest text).
intent: one of chat, question, venting, plan, checkin.`;
async function updateMemory(env, phone, mem, text, reply) {
  const r = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: { "x-api-key": env.ANTHROPIC_API_KEY, "anthropic-version": "2023-06-01", "content-type": "application/json" },
    body: JSON.stringify({ model: "claude-haiku-5-5", max_tokens: 500, thinking: { type: "disabled" }, system: MEMORY_PROMPT,
      messages: [{ role: "user", content: `notes: ${JSON.stringify({ facts: mem.facts, dates: mem.dates })}\n\ntheir text: ${text}\n\nbuddy reply: ${reply}` }] }),
  });
  if (!r.ok) throw new Error(`memory anthropic ${r.status}`);
  const d = await r.json();
  const raw = (d.content || []).filter(c => c.type === "text").map(c => c.text).join("");
  const parsed = parseMemory(raw);
  if (!parsed) return;
  const next = { ...mem, ...parsed, lastSeen: new Date().toISOString() };
  await env.BUDDY_KV.put(`mem:${phone}`, JSON.stringify(next), { expirationTtl: 180 * 86400 });
}
const MOODS = ["stressed", "anxious", "sad", "annoyed", "hyped", "chill", "neutral"];
const RULE = /^(weekly|biweekly):(monday|tuesday|wednesday|thursday|friday|saturday|sunday)$|^monthly:([1-9]|[12]\d|3[01]|last)$|^once:\d{4}-\d{2}-\d{2}$/;
const SENSITIVE = /\b\d{9,}\b|\b(ssn|social security|password|routing|account number|card number|diagnos|medication|suicid|self[- ]harm)\b/i;
export function parseMemory(raw) {
  const m = String(raw || "").match(/\{[\s\S]*\}/);
  if (!m) return null;
  let j; try { j = JSON.parse(m[0]); } catch { return null; }
  const facts = (Array.isArray(j.facts) ? j.facts : []).map(f => String(f).trim().slice(0, 80)).filter(f => f && !SENSITIVE.test(f)).slice(0, 15);
  const dates = (Array.isArray(j.dates) ? j.dates : []).filter(x => x && RULE.test(String(x.rule))).map(x => ({ label: String(x.label || "").slice(0, 30), rule: String(x.rule) })).slice(0, 5);
  return { facts, dates, mood: MOODS.includes(j.mood) ? j.mood : "neutral", intent: String(j.intent || "chat").slice(0, 12) };
}

// ---------- Smart first-move texts (cron, ~9:30am PT) ----------
const DAYS = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];
function ptToday(now = new Date()) {
  const s = now.toLocaleDateString("en-CA", { timeZone: "America/Los_Angeles" });   // YYYY-MM-DD
  const d = new Date(s + "T12:00:00Z");
  const last = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate();
  return { iso: s, dow: DAYS[d.getUTCDay()], dom: d.getUTCDate(), isLast: d.getUTCDate() === last };
}
export function dueDate(dates, nudged, today) {
  for (const x of dates || []) {
    const [kind, v] = x.rule.split(":");
    const lastNudge = nudged && nudged[x.label] ? (Date.parse(today.iso) - Date.parse(nudged[x.label])) / 86400000 : Infinity;
    const hit = (kind === "weekly" && v === today.dow && lastNudge >= 6)
      || (kind === "biweekly" && v === today.dow && lastNudge >= 13)
      || (kind === "monthly" && (v === "last" ? today.isLast : Number(v) === today.dom) && lastNudge >= 20)
      || (kind === "once" && v === today.iso && lastNudge >= 1);
    if (hit) return x;
  }
  return null;
}
async function runNudges(env) {
  const kv = env.BUDDY_KV, today = ptToday(), m = month();
  const cap = Number(env.MONTHLY_CREDIT_CAP || 80);
  let cursor, sent = 0;
  do {
    const page = await kv.list({ prefix: "mem:", cursor });
    cursor = page.list_complete ? null : page.cursor;
    for (const k of page.keys) {
      if (sent >= Number(env.MAX_NUDGES_PER_DAY || 10)) return { sent };
      const phone = k.name.slice(4);
      const mem = await getMemory(kv, phone);
      const quietDays = mem.lastSeen ? (Date.now() - Date.parse(mem.lastSeen)) / 86400000 : 999;
      if (quietDays > 30 || quietDays < 0.5) continue;           // only people active this month, and not mid-conversation
      const due = dueDate(mem.dates, mem.nudged, today);
      if (!due) continue;
      const plan = await planFor(env, phone);
      const used = await getNum(kv, `credits:${m}`);
      if (plan === "free" && used >= cap) continue;
      const hKey = `h:${phone}`;
      const history = JSON.parse((await kv.get(hKey)) || "[]");
      const cue = `(no new text from them. you're texting first today because it's their ${due.label}. send one short, natural opener that shows you remembered. no "hey!" opener, no buying advice.)`;
      const nudge = clean(await askClaude(env, { memory: mem.facts, mood: mem.mood }, history, cue));
      if (!nudge || nudge.startsWith("[HUMAN]")) continue;
      await sendText(env, phone, { reply: nudge, kind: "nudge", reason: due.label });
      if (plan === "free") await kv.put(`credits:${m}`, String(used + smsCredits(nudge)), { expirationTtl: 40 * 86400 });
      await kv.put(hKey, JSON.stringify([...history, { role: "user", content: `(you texted first: ${due.label})` }, { role: "assistant", content: nudge }].slice(-12)), { expirationTtl: 60 * 86400 });
      await kv.put(`mem:${phone}`, JSON.stringify({ ...mem, nudged: { ...(mem.nudged || {}), [due.label]: today.iso } }), { expirationTtl: 180 * 86400 });
      sent++;
    }
  } while (cursor);
  return { sent };
}

// ---------- Check-ins: 2h after signup, then after 3 quiet days, then 1 week after that ----------
// ci:<+1phone> = { joinedAt, lastIn, sent2h, s3, s7 }. Any text from them restarts the quiet clock,
// so after they go quiet again they get the 3-day and 1-week check-ins again. After the 1-week one,
// the buddy stays quiet until they text. Texts go out only 10am-8pm Pacific (cron runs hourly).
const HOUR = 3600000, DAY = 86400000;
export function checkinDue(r, now = Date.now()) {
  if (!r || !r.joinedAt || r.off) return null;
  if (!r.sent2h) {
    if (now - r.joinedAt < 2 * HOUR) return null;
    if (r.lastIn && r.lastIn > r.joinedAt) return "skip2h";       // they already replied: no 2h text
    return "2h";
  }
  const last = Math.max(r.joinedAt, r.lastIn || 0);
  const s3 = r.s3 && r.s3 > last ? r.s3 : 0;
  const s7 = r.s7 && r.s7 > last ? r.s7 : 0;
  if (!s3) return now - last >= 3 * DAY ? "3d" : null;
  if (!s7) return now - s3 >= 7 * DAY ? "1w" : null;
  return null;
}
const BUILD = "read the whole thread above and build on it: pick up from the last thing either of you said, never repeat a question you already asked, never reintroduce yourself, never restart. the match quiz is retired, don't send anyone to it. no buying advice.";
export const CHECKIN_CUES = {
  "2h": `(no reply yet to your welcome texts from about 2 hours ago. send one short, easy follow-up that builds on your welcome question without re-asking it, so it's fine if they never answer. no "hey!" opener. ${BUILD})`,
  "3d": `(they haven't texted in 3 days. send one short, low-pressure check-in that continues where the thread left off. don't guilt them for being quiet, no "??". ${BUILD})`,
  "1w": `(still nothing a week after your last check-in. this is your last text until they reach out, so make it a light, warm callback to something from the thread that's easy to answer or ignore. no guilt, no "??". ${BUILD})`,
};
export function inSendWindow(now = new Date()) {
  const h = Number(now.toLocaleString("en-US", { timeZone: "America/Los_Angeles", hour: "numeric", hourCycle: "h23" }));
  return h >= 10 && h < 20;
}
const ciKey = phone => `ci:${toE164(phone)}`;
async function getCi(kv, phone) { try { return JSON.parse((await kv.get(ciKey(phone))) || "null"); } catch { return null; } }
async function putCi(kv, phone, r) { await kv.put(ciKey(phone), JSON.stringify(r), { expirationTtl: 400 * DAY }); }
async function markInbound(env, phone) {
  if (!toE164(phone)) return;
  const r = (await getCi(env.BUDDY_KV, phone)) || { joinedAt: Date.now(), sent2h: true };   // texted before we saw a signup
  await putCi(env.BUDDY_KV, phone, { ...r, lastIn: Date.now(), off: false });
}
async function smsSubscribed(env, phone) { return (await smsProfile(env, phone)).subscribed; }
async function smsProfile(env, phone) {
  const r = await fetch(`https://a.klaviyo.com/api/profiles/?filter=${encodeURIComponent(`equals(phone_number,"${toE164(phone)}")`)}&additional-fields[profile]=subscriptions`, {
    headers: { Authorization: "Klaviyo-API-Key " + env.KLAVIYO_BUDDY_KEY, revision: "2024-10-15", accept: "application/vnd.api+json" } });
  if (!r.ok) throw new Error(`klaviyo profile lookup ${r.status}`);
  const p = ((await r.json()).data || [])[0];
  const c = p && p.attributes.subscriptions && p.attributes.subscriptions.sms && p.attributes.subscriptions.sms.marketing;
  return { subscribed: !!c && c.consent === "SUBSCRIBED", goal: (p && p.attributes.properties && p.attributes.properties.buddy_goal) || "" };
}
// The welcome texts Klaviyo sends (flows "Welcome v4" and "Welcome safety net"), so every later
// text builds on them instead of starting over. Keep in sync with those flows and SMS_PLAYBOOK.md.
export const WELCOME_1A = "hey it's your modellab buddy 👋 you're locked in. i'll text when markets get wild + when a new model drops. reply STOP anytime";
export const WELCOME_1B = {
  panic: "quick q: what almost made you sell last time? one word is fine",
  monthly: "what day do you get paid? i'll nudge you that day",
  basics: "rate your investing knowledge 1-10. no judgment fr",
  model: "want a starting point? the library has every model in plain english: modellab.hidanielkang.com/library/",
};
export const welcomeHistory = goal => [
  { role: "user", content: "(they just signed up for your texts)" },
  { role: "assistant", content: WELCOME_1A + "\n" + (WELCOME_1B[goal] || WELCOME_1B.model) },
];
// Klaviyo flow (added to the Text Buddy list) -> POST /joined {phone}. No shared secret: like /stop,
// we only act after Klaviyo itself confirms the number is subscribed.
async function handleJoined(env, phoneIn) {
  const phone = toE164(phoneIn);
  if (!phone) return { skipped: "no phone" };
  const prof = await smsProfile(env, phone);
  if (!prof.subscribed) return { skipped: "not subscribed" };
  const r = await getCi(env.BUDDY_KV, phone);
  if (r && Date.now() - r.joinedAt < 30 * DAY) return { skipped: "already tracked" };
  await putCi(env.BUDDY_KV, phone, { joinedAt: Date.now(), lastIn: r && r.lastIn || 0, sent2h: false });
  const hKey = `h:${phone}`, history = JSON.parse((await env.BUDDY_KV.get(hKey)) || "[]");
  if (!history.length) await env.BUDDY_KV.put(hKey, JSON.stringify(welcomeHistory(prof.goal)), { expirationTtl: 60 * DAY });
  return { ok: "tracking", phone, goal: prof.goal || "model" };
}
// One-time: start tracking people who were already on the list (no 2-hour text for them).
async function seedCheckins(env) {
  if (!env.BUDDY_LIST_ID || (await env.BUDDY_KV.get("ci_seeded_v1"))) return { skipped: true };
  let url = `https://a.klaviyo.com/api/lists/${env.BUDDY_LIST_ID}/profiles/?fields[profile]=phone_number,joined_group_at&page[size]=100`, n = 0;
  while (url) {
    const r = await fetch(url, { headers: { Authorization: "Klaviyo-API-Key " + env.KLAVIYO_BUDDY_KEY, revision: "2024-10-15", accept: "application/vnd.api+json" } });
    if (!r.ok) { console.log("seed: list read failed", r.status); return { error: r.status }; }
    const d = await r.json();
    for (const p of d.data || []) {
      const phone = p.attributes.phone_number;
      if (!phone || (await getCi(env.BUDDY_KV, phone))) continue;
      const mem = await getMemory(env.BUDDY_KV, phone);
      const joined = Date.parse(p.attributes.joined_group_at) || Date.now();
      await putCi(env.BUDDY_KV, phone, { joinedAt: joined, lastIn: mem.lastSeen ? Date.parse(mem.lastSeen) : 0, sent2h: true });
      n++;
    }
    url = d.links && d.links.next;
  }
  await env.BUDDY_KV.put("ci_seeded_v1", new Date().toISOString());
  return { seeded: n };
}
async function runCheckins(env) {
  if (!inSendWindow()) return { skipped: "outside 10am-8pm PT" };
  const kv = env.BUDDY_KV, m = month(), cap = Number(env.CHECKIN_MONTHLY_CAP || 40);
  let cursor, sent = 0;
  do {
    const page = await kv.list({ prefix: "ci:", cursor });
    cursor = page.list_complete ? null : page.cursor;
    for (const k of page.keys) {
      const phone = k.name.slice(3);
      const r = await getCi(kv, phone);
      const due = checkinDue(r);
      if (!due) continue;
      if (due === "skip2h") { await putCi(kv, phone, { ...r, sent2h: true }); continue; }
      const used = await getNum(kv, `cicredits:${m}`);
      if (used >= cap) return { sent, capped: true };
      if (!(await smsSubscribed(env, phone))) { await putCi(kv, phone, { ...r, off: true }); continue; }
      const mem = await getMemory(kv, phone);
      const history = JSON.parse((await kv.get(`h:${phone}`)) || "[]");
      const text = clean(await askClaude(env, { memory: mem.facts, mood: mem.mood }, history, CHECKIN_CUES[due]));
      if (!text || text.startsWith("[HUMAN]")) continue;
      await sendText(env, phone, { reply: text, kind: "checkin", reason: due });
      const now = Date.now();
      await putCi(kv, phone, { ...r, ...(due === "2h" ? { sent2h: true } : due === "3d" ? { s3: now } : { s7: now }) });
      await kv.put(`cicredits:${m}`, String(used + smsCredits(text)), { expirationTtl: 40 * DAY });
      await kv.put(`h:${phone}`, JSON.stringify([...history, { role: "user", content: `(you checked in first: ${due})` }, { role: "assistant", content: text }].slice(-12)), { expirationTtl: 60 * DAY });
      sent++;
    }
  } while (cursor);
  return { sent };
}

// ---------- Stripe: verify the webhook signature, then mark the phone number pro / free ----------
async function hmacHex(secret, msg) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(msg));
  return [...new Uint8Array(sig)].map(b => b.toString(16).padStart(2, "0")).join("");
}
async function verifyStripe(secret, raw, header, tolerance = 300) {
  if (!secret || !header) return false;
  const parts = Object.fromEntries(header.split(",").map(x => x.split("=")).filter(x => x.length === 2).map(([k, v]) => [k, v]));
  const all = header.split(",").filter(x => x.startsWith("v1=")).map(x => x.slice(3));
  const t = Number(parts.t);
  if (!t || !all.length || Math.abs(Date.now() / 1000 - t) > tolerance) return false;
  const want = await hmacHex(secret, `${t}.${raw}`);
  return all.some(v => v.length === want.length && v === want);
}
async function setPlan(env, phone, active, extra) {
  const p = toE164(phone); if (!p) return false;
  const was = (await env.BUDDY_KV.get(`sub:${p}`)) === "active";
  if (was === active) return false;          // no change (e.g. renewal, card update, cancel scheduled for later): no text
  if (active) await env.BUDDY_KV.put(`sub:${p}`, "active");
  else await env.BUDDY_KV.delete(`sub:${p}`);
  await klaviyoEvent(env, active ? "Buddy Pro Started" : "Buddy Pro Ended", p, null, { plan: active ? "pro" : "free", ...extra });
  return true;
}
async function handleStripe(env, event) {
  const o = event.data && event.data.object || {};
  if (event.type === "checkout.session.completed") {
    const phone = o.client_reference_id || (o.customer_details && o.customer_details.phone);
    if (!phone || !o.subscription) return { skipped: "no phone or not a subscription" };
    await env.BUDDY_KV.put(`subid:${o.subscription}`, toE164(phone));
    await env.BUDDY_KV.put(`phonesub:${toE164(phone)}`, o.subscription);
    await setPlan(env, phone, true, { subscription: o.subscription });
    return { ok: "pro on", phone: toE164(phone) };
  }
  if (event.type === "customer.subscription.updated" || event.type === "customer.subscription.deleted") {
    const phone = await env.BUDDY_KV.get(`subid:${o.id}`);
    if (!phone) return { skipped: "unknown subscription" };
    const active = event.type === "customer.subscription.updated" && ["active", "trialing", "past_due"].includes(o.status);
    await setPlan(env, phone, active, { subscription: o.id, status: o.status || "deleted" });
    return { ok: active ? "pro kept" : "pro off", phone };
  }
  return { ignored: event.type };
}

// ---------- STOP cancels Pro: Klaviyo flow (on SMS unsubscribe) -> POST /stop {phone} ----------
// No shared secret needed: we only cancel after Klaviyo itself confirms the number is unsubscribed.
async function smsUnsubscribed(env, phone) {
  const r = await fetch(`https://a.klaviyo.com/api/profiles/?filter=${encodeURIComponent(`equals(phone_number,"${phone}")`)}&additional-fields[profile]=subscriptions`, {
    headers: { Authorization: "Klaviyo-API-Key " + env.KLAVIYO_BUDDY_KEY, revision: "2024-10-15", accept: "application/vnd.api+json" } });
  if (!r.ok) throw new Error(`klaviyo profile lookup ${r.status}`);
  const p = ((await r.json()).data || [])[0];
  const c = p && p.attributes.subscriptions && p.attributes.subscriptions.sms && p.attributes.subscriptions.sms.marketing;
  return !!c && c.consent === "UNSUBSCRIBED";
}
async function handleStop(env, phoneIn) {
  const phone = toE164(phoneIn);
  const sub = phone && await env.BUDDY_KV.get(`phonesub:${phone}`);
  if (!sub || (await env.BUDDY_KV.get(`sub:${phone}`)) !== "active") return { skipped: "not pro" };
  if (!env.STRIPE_SECRET_KEY) return { skipped: "no stripe key yet" };
  if (!(await smsUnsubscribed(env, phone))) return { skipped: "klaviyo says still subscribed" };
  const r = await fetch(`https://api.stripe.com/v1/subscriptions/${sub}`, { method: "DELETE", headers: { Authorization: "Bearer " + env.STRIPE_SECRET_KEY } });
  if (!r.ok) throw new Error(`stripe cancel ${r.status}: ${(await r.text()).slice(0, 200)}`);
  await setPlan(env, phone, false, { subscription: sub, status: "canceled_by_stop" });
  return { ok: "pro canceled after STOP", phone };
}

export default {
  async scheduled(event, env, ctx) {
    if (new Date(event.scheduledTime || Date.now()).getUTCHours() === 17)
      ctx.waitUntil(runNudges(env).then(r => console.log("nudges", JSON.stringify(r))).catch(e => console.log("nudge error", e.message)));
    ctx.waitUntil(seedCheckins(env).then(() => runCheckins(env)).then(r => console.log("checkins", JSON.stringify(r))).catch(e => console.log("checkin error", e.message)));
  },
  async fetch(req, env, ctx) {
    if (new URL(req.url).pathname === "/stop" && req.method === "POST") {
      let b = {}; try { b = await req.json(); } catch { return json({ error: "bad json" }, 400); }
      try { return json(await handleStop(env, b.phone)); } catch (e) { return json({ error: e.message }, 500); }
    }
    if (new URL(req.url).pathname === "/joined" && req.method === "POST") {
      let b = {}; try { b = await req.json(); } catch { return json({ error: "bad json" }, 400); }
      try { return json(await handleJoined(env, b.phone)); } catch (e) { return json({ error: e.message }, 500); }
    }
    const url = new URL(req.url);
    if (url.pathname === "/stripe" && req.method === "POST") {   // Stripe can't send our secret header; it signs instead
      const raw = await req.text();
      if (!(await verifyStripe(env.STRIPE_WEBHOOK_SECRET, raw, req.headers.get("stripe-signature")))) return json({ error: "bad signature" }, 400);
      try { return json(await handleStripe(env, JSON.parse(raw))); } catch (e) { return json({ error: e.message }, 500); }
    }
    if (url.pathname === "/twilio" && req.method === "POST") {   // Twilio inbound SMS: instant path
      const params = Object.fromEntries(new URLSearchParams(await req.text()));
      if (!(await twilioSignatureOk(env.TWILIO_TOKEN, env.TWILIO_WEBHOOK_URL || url.href, params, req.headers.get("x-twilio-signature")))) return new Response("bad signature", { status: 403 });
      const body = { phone: params.From, text: params.Body || "" };
      ctx.waitUntil(handle(env, body).then(r => console.log(JSON.stringify(r))).catch(async e => {
        console.log("buddy error", e.message);
        try { await env.BUDDY_KV.put("last_error", JSON.stringify({ at: new Date().toISOString(), error: e.message }), { expirationTtl: 30 * 86400 }); } catch {}
        try { await klaviyoEvent(env, "Buddy Error", body.phone, null, { error: String(e.message).slice(0, 500) }); } catch {}
      }));
      return new Response("<Response/>", { headers: { "content-type": "text/xml" } });   // empty reply; ours goes out via the API
    }
    if (req.headers.get("x-buddy-secret") !== env.BUDDY_SECRET) return json({ error: "unauthorized" }, 401);
    if (url.pathname === "/status") {
      const m = month();
      if (url.searchParams.get("phone")) return json({ plan: await planFor(env, url.searchParams.get("phone")), replies_this_month: await getNum(env.BUDDY_KV, `p:${m}:${url.searchParams.get("phone")}`) });
      return json({ last_error: JSON.parse((await env.BUDDY_KV.get("last_error")) || "null"), paid_credits_used: await getNum(env.BUDDY_KV, `paidcredits:${m}`), last_payload_keys: Object.keys(JSON.parse((await env.BUDDY_KV.get("seen_payload")) || "{}")), month: m, credits_used: await getNum(env.BUDDY_KV, `credits:${m}`), cap: Number(env.MONTHLY_CREDIT_CAP || 80), model: env.MODEL });
    }
    if (url.pathname === "/reply" && req.method === "POST") {
      let body = {};
      try { body = await req.json(); } catch { return json({ error: "bad json" }, 400); }
      if (url.searchParams.get("dry") === "1") {   // test the brain without texting anyone or using credits
        const history = JSON.parse((await env.BUDDY_KV.get(`dry:${body.phone || "x"}`)) || "[]");
        const reply = clean(await askClaude(env, body, history, String(body.text || "")));
        await env.BUDDY_KV.put(`dry:${body.phone || "x"}`, JSON.stringify([...history, { role: "user", content: String(body.text || "") }, { role: "assistant", content: reply }].slice(-12)), { expirationTtl: 3600 });
        return json({ reply, credits: smsCredits(reply), debug: askClaude.last });
      }
      ctx.waitUntil(handle(env, body).then(r => console.log(JSON.stringify(r))).catch(async e => {
        console.log("buddy error", e.message);
        // Surface failures where Daniel (and Claude, via the Klaviyo API) can see them.
        try { await env.BUDDY_KV.put("last_error", JSON.stringify({ at: new Date().toISOString(), error: e.message }), { expirationTtl: 30 * 86400 }); } catch {}
        try { await klaviyoEvent(env, "Buddy Error", body.phone || null, body.phone ? null : env.ALERT_EMAIL, { error: String(e.message).slice(0, 500) }); } catch (e2) { console.log("klaviyo error event failed", e2.message); }
      }));
      return json({ accepted: true });   // answer Klaviyo fast; the reply is sent in the background
    }
    return json({ error: "not found" }, 404);
  },
};
export { smsCredits, clean, verifyStripe, planFor, handleStripe, handle, toE164, handleStop, handleJoined, runCheckins };
