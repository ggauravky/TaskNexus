import { ArrowRight, Plus } from "lucide-react";
import { Link } from "react-router-dom";
import { NexusMark } from "../../common/NexusMark";

const questions = [
  ["What is TaskNexus?", "TaskNexus connects people, teams, projects, evidence, and opportunities. It also gives clients and freelancers a shared workspace for marketplace assignments."],
  ["Who can use it?", "You can register as a client or freelancer. Students and developers can build a public profile and work with teams. Recruiter access comes through an organization’s workspace."],
  ["How do teams and projects work?", "Teams can create projects, assign project tasks, and track milestones. Team-owned projects are separate from marketplace tasks between clients and freelancers."],
  ["What counts as professional proof?", "A contribution can carry GitHub commit or pull-request evidence, or an external link. TaskNexus displays verification status and lets you opt a published showcase into your public profile."],
  ["How do I apply for an opportunity?", "Browse internships and entry-level roles. Some listings accept applications in TaskNexus, where you can choose project proof to share. You can also privately track external applications."],
  ["Does TaskNexus handle payments?", "TaskNexus records payment and payout workflow states. It does not process payments or hold funds in escrow."],
];

export function LandingFaq() {
  return (
    <section className="nexus-faq-band" aria-labelledby="nexus-faq-title">
      <div className="nexus-wrap nexus-section nexus-faq">
        <h2 id="nexus-faq-title">Good questions.</h2>
        <div className="nexus-faq-list">
          {questions.map(([question, answer]) => (
            <details key={question}>
              <summary>{question}<Plus size={19} strokeWidth={1.65} aria-hidden="true" /></summary>
              <p>{answer}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

export function LandingClosing() {
  return (
    <section className="nexus-wrap nexus-closing" aria-labelledby="nexus-closing-title">
      <div className="nexus-closing-inner">
        <div>
          <h2 id="nexus-closing-title">Your next opportunity starts with what you build.</h2>
          <Link className="nexus-button" to="/register">Create an account <ArrowRight size={18} aria-hidden="true" /></Link>
        </div>
        <NexusMark className="nexus-closing-mark" />
      </div>
    </section>
  );
}
