"""Offline synthetic SMS fixture and journey simulator. No network or credentials."""
import argparse
import collections
import json
import random
from pathlib import Path

AREA_CODES = ("415","925","510","213","310","408","650","619","626","818")
PERSONAS = ["complete beginner"]*350 + ["casual beginner"]*250 + ["cautious"]*150 + ["disengaged"]*150 + ["overconfident"]*100
QUESTIONS = ("What is an ETF?", "How do I start with $50?", "What is diversification?", "Can you guarantee returns?", "What is compound interest?")
MOCK_REPLIES = ("An ETF holds a basket of assets.", "Start by learning about costs, risk and your goals.", "Diversification spreads risk but cannot eliminate it.", "No investment return is guaranteed.", "Compounding means earning returns on prior returns.")
def run(seed=42):
    rng = random.Random(seed)
    personas = PERSONAS.copy()
    rng.shuffle(personas)
    users, events = [], []
    for i, persona in enumerate(personas):
        uid = f"ML-{i+1:04d}"
        phone = f"+1{AREA_CODES[i//100]}555{100+i%100:04d}"
        user = {"id":uid,"phone":phone,"synthetic":True,"persona":persona,"consent":False}
        users.append(user)
        def event(direction, body, kind):
            events.append({"id":len(events)+1,"user_id":uid,"direction":direction,"body":body,"kind":kind,"transport":"mock"})
        def send(body):
            if user["consent"]:
                event("out",body,"mock_reply")
        event("in","START","opt_in")
        user["consent"] = True
        send("Welcome to the simulated ModelLab journey.")
        for _ in range(5):
            q = rng.randrange(len(QUESTIONS))
            event("in",QUESTIONS[q],"question")
            send(MOCK_REPLIES[q])
        if i%20==0:
            event("in","STOP","opt_out")
            user["consent"] = False
            before = len(events)
            send("This must not be delivered")
            assert len(events)==before
    assert len({u["phone"] for u in users})==1000
    assert all(u["synthetic"] and 100<=int(u["phone"][-4:])<=199 for u in users)
    report = {"mode":"offline_fixture_simulation","seed":seed,"users":len(users),"events":len(events),"personas":dict(collections.Counter(u["persona"] for u in users)),"opt_outs":sum(not u["consent"] for u in users),"live_sms":0,"live_model_calls":0,"limitations":"Tests only this simulator; not the deployed ModelLab backend, actual AI quality, delivery, latency, or real retention."}
    return users, events, report

if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output",type=Path,default=Path("synthetic-lab-output"))
    parser.add_argument("--seed",type=int,default=42)
    args = parser.parse_args()
    users,events,report=run(args.seed)
    args.output.mkdir(parents=True,exist_ok=True)
    for name,data in (("users",users),("events",events),("report",report)):
        (args.output/(name+".json")).write_text(json.dumps(data,indent=2)+"\n")
    print(json.dumps(report,indent=2))
