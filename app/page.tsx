import Link from "next/link";
import Nav, { Footer } from "@/components/Nav";
import { LIMITS, PRICES, dollars } from "@/lib/plans";

export const dynamic = "force-dynamic";

function HeroVisual() {
  return (
    <div className="hero-visual" aria-label="Example of a training message with red flags marked">
      <div className="mail review">
        <div className="mail-top">
          <div className="mail-app">State University Mail</div>
          <div className="mail-me">JR</div>
        </div>
        <div className="mail-cols">
          <div className="mail-read">
            <h2 className="mail-subject">
              <span className="seg hit" data-n="1">ACTION REQUIRED: Spring refund on hold</span>
            </h2>
            <div className="mail-from">
              <div className="avatar" style={{ background: "#2f5d8a" }}>FA</div>
              <div>
                <span className="seg hit" data-n="2">
                  <strong className="who">Office of Financial Aid</strong>{" "}
                  <span className="addr">&lt;refunds@stateu-finaid.com&gt;</span>
                </span>
                <div className="addr">to Jordan Rivera</div>
              </div>
            </div>
            <div className="mail-body">
              Hi Jordan,{"\n\n"}Your spring refund of $1,284.50 is ready, but we couldn&apos;t verify your direct deposit.{" "}
              <span className="seg miss" data-n="3">Confirm within 24 hours or the refund will be returned to the federal program.</span>
              {"\n\n"}
              <span className="seg link hit" data-n="4">Verify my account</span>
              {"\n\n"}Office of Student Financial Aid
            </div>
          </div>
        </div>
      </div>
      <ol className="hero-flags">
        <li><b>1</b>All-caps urgency in the subject line</li>
        <li><b>2</b>Lookalike sender: the school uses stateu.edu, not stateu-finaid.com</li>
        <li className="missed"><b>3</b>A 24-hour threat (missed by this member)</li>
        <li><b>4</b>The button leads to stateu-portal.verify-id.co</li>
      </ol>
    </div>
  );
}

export default function Home() {
  return (
    <>
      <Nav />
      <main>
        <section className="hero">
          <div className="container">
            <div>
              <div className="eyebrow">Security awareness training</div>
              <h1 className="display">Teach your members to recognize phishing before it costs them.</h1>
              <p className="lead">
                PhishProof puts realistic scam emails and texts, written for your school and your organization, into a
                simulated inbox. Members learn to spot them, organizers see who&apos;s ready, and anyone can check a
                suspicious message they actually received.
              </p>
              <div className="btn-row">
                <Link href="/signup" className="btn lg">Create a free account</Link>
                <Link href="#organizations" className="btn secondary lg">For organizers</Link>
              </div>
              <p className="hero-note">Free plan available. No card required.</p>
            </div>
            <HeroVisual />
          </div>
        </section>

        <section className="section">
          <div className="container">
            <div className="section-head">
              <h2>One platform, three ways to stay ahead of scammers</h2>
              <p>Built around the scams that actually reach students and small teams: refund notices, internship offers, dues requests and messages from people they trust.</p>
            </div>
            <div className="cols-3">
              <div>
                <span className="idx">01 / Training</span>
                <h3>Simulated inbox training</h3>
                <p>Five-message sessions that mix phishing with legitimate mail, so members practice the real decision: trust it or report it.</p>
              </div>
              <div>
                <span className="idx">02 / Protection</span>
                <h3>Suspicious message checker</h3>
                <p>Paste an email or upload a screenshot and get a verdict, the exact warning signs, and what to do next.</p>
              </div>
              <div>
                <span className="idx">03 / Oversight</span>
                <h3>Organizer reporting</h3>
                <p>Invite members, see who has trained and who is struggling, and export a report for your advisor or leadership.</p>
              </div>
            </div>
          </div>
        </section>

        <section className="section alt" id="training">
          <div className="container split">
            <div>
              <div className="eyebrow">Inbox training</div>
              <h2>Practice in something that looks like a real inbox</h2>
              <p className="muted">
                Messages appear in a mock mail client or phone, with real-looking senders, links you can inspect and
                believable details about your campus. Some are scams. Some are legitimate. Members have to decide.
              </p>
              <ol className="steps">
                <li><strong>Read the message</strong><span>Check the sender&apos;s full address and hover over links to see where they really go.</span></li>
                <li><strong>Flag what looks off</strong><span>Click suspicious parts of the message to mark them.</span></li>
                <li><strong>Make the call</strong><span>Report it as phishing or trust it as legitimate.</span></li>
                <li><strong>See the breakdown</strong><span>Every red flag explained, what you missed, and how to verify a message like it safely.</span></li>
              </ol>
              <p className="muted">Sessions get harder as they go, and seven short lessons with quizzes cover the tactics behind each scam.</p>
            </div>
            <div className="phone-wrap review">
              <div className="phone">
                <div className="phone-status"><span>9:41</span><span>5G</span></div>
                <div className="phone-head">
                  <div className="avatar">#</div>
                  <span className="seg hit num" data-n="1">+1 (555) 014-2290</span>
                </div>
                <div className="phone-thread">
                  <div className="phone-meta">Text Message · Today 9:38 AM</div>
                  <div className="bubble">
                    Hey it&apos;s Priya (ISA treasurer).{" "}
                    <span className="seg hit" data-n="2">New Zelle for Diwali Night tickets since the club account is frozen</span>
                    {": "}send $45 to isa.events.treasury@gmail.com.{" "}
                    <span className="seg miss" data-n="3">Need it by 5pm or your spot goes to the waitlist!</span>
                  </div>
                  <div className="phone-unknown">This sender is not in your contacts.</div>
                </div>
                <div className="phone-input">Text Message</div>
              </div>
            </div>
          </div>
        </section>

        <section className="section" id="checker">
          <div className="container split">
            <div>
              <div className="verdict phishing" style={{ marginBottom: 0 }}>
                <div>
                  <span className="badge bad">Likely phishing</span>
                  <h2>This is a fake internship offer designed to collect your bank details.</h2>
                  <p className="small" style={{ margin: 0 }}>
                    The &ldquo;recruiter&rdquo; writes from a free Gmail address, offers pay without an interview, and asks you to
                    deposit a check and buy equipment from their vendor.
                  </p>
                </div>
                <div className="risk"><div className="n">94</div><div className="l">Risk score</div></div>
              </div>
              <div className="panel" style={{ marginTop: 12 }}>
                <div className="panel-body small">
                  <span className="badge bad">high risk</span>
                  <q style={{ display: "block", fontFamily: "var(--mono)", background: "var(--bg)", padding: "6px 10px", margin: "8px 0", quotes: "none" }}>
                    we will mail you a check to purchase your home-office equipment
                  </q>
                  <span className="muted">Fake check scams: the check bounces after you&apos;ve paid the &ldquo;vendor&rdquo; with your own money.</span>
                </div>
              </div>
            </div>
            <div>
              <div className="eyebrow">Message checker</div>
              <h2>Not sure about a message you got? Check it.</h2>
              <p className="muted">
                Paste the text, drop in the .eml file, or upload a screenshot from your phone. PhishProof reads the sender,
                links and wording the way a security analyst would, and tells you what to do.
              </p>
              <ul className="checklist">
                <li>A clear verdict and a 0–100 risk score</li>
                <li>Each warning sign quoted from the message, with why it matters</li>
                <li>Step-by-step next actions, including what to do if you already clicked</li>
                <li>We store the verdict, never the message itself</li>
              </ul>
              <Link href="/signup" className="btn">Try the checker</Link>
            </div>
          </div>
        </section>

        <section className="section alt" id="organizations">
          <div className="container split">
            <div>
              <div className="eyebrow">For organizers</div>
              <h2>Know which members are ready, and which aren&apos;t</h2>
              <p className="muted">
                Club officers and small-business owners can set up an organization in a minute. Invite members by link or
                email, then follow their progress from one team view.
              </p>
              <ul className="checklist">
                <li>Invite links, email invites and organizer roles</li>
                <li>Each member&apos;s sessions, average score, scams reported and lessons completed</li>
                <li>The scam types your team falls for most</li>
                <li>CSV export for advisors, leadership or compliance records (Club Pro)</li>
              </ul>
            </div>
            <div className="panel" style={{ marginBottom: 0 }}>
              <div className="panel-head">
                <h3>Indian Students Association</h3>
                <span className="small muted">12 members</span>
              </div>
              <div className="table-wrap">
                <table className="table">
                  <thead>
                    <tr><th>Member</th><th className="num">Sessions</th><th className="num">Avg score</th><th>Last active</th></tr>
                  </thead>
                  <tbody>
                    <tr><td>Priya Shah</td><td className="num">4</td><td className="num"><span className="badge ok">90</span></td><td>Today</td></tr>
                    <tr><td>Maya Robinson</td><td className="num">3</td><td className="num"><span className="badge ok">82</span></td><td>2 days ago</td></tr>
                    <tr><td>Jordan Lee</td><td className="num">2</td><td className="num"><span className="badge warn">63</span></td><td>9 days ago</td></tr>
                    <tr><td>Ethan Brooks</td><td className="num">0</td><td className="num">–</td><td>Never</td></tr>
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </section>

        <section className="section" id="pricing">
          <div className="container">
            <div className="section-head">
              <h2>Pricing</h2>
              <p>Start free. Upgrade when you want more practice, or when your whole organization is training.</p>
            </div>
            <div className="pricing">
              <div className="plan">
                <h3>Free</h3>
                <p className="muted small">For trying PhishProof on your own.</p>
                <div className="price">$0</div>
                <ul className="checklist">
                  <li>{LIMITS.free.messagesPerDay / 5} training sessions a day</li>
                  <li>{LIMITS.free.checksPerDay} message checks a day</li>
                  <li>All 7 lessons and quizzes</li>
                  <li>Organizations up to {LIMITS.free.orgMembers} members</li>
                </ul>
                <Link href="/signup" className="btn secondary block">Create free account</Link>
              </div>
              <div className="plan">
                <h3>Pro</h3>
                <p className="muted small">{PRICES.pro.blurb}</p>
                <div className="price">{dollars(PRICES.pro.amount)}<small> / month</small></div>
                <ul className="checklist">
                  <li>{LIMITS.pro.messagesPerDay / 5} training sessions a day</li>
                  <li>{LIMITS.pro.checksPerDay} message checks a day</li>
                  <li>Everything in Free</li>
                </ul>
                <Link href="/upgrade?plan=pro" className="btn secondary block">Get Pro</Link>
              </div>
              <div className="plan featured">
                <h3>Club Pro</h3>
                <p className="muted small">{PRICES.club.blurb}</p>
                <div className="price">{dollars(PRICES.club.amount)}<small> / month per organization</small></div>
                <ul className="checklist">
                  <li>Pro limits for every member</li>
                  <li>Up to {LIMITS.pro.orgMembers} members</li>
                  <li>Team reporting and CSV export</li>
                </ul>
                <Link href="/upgrade?plan=club" className="btn block">Get Club Pro</Link>
              </div>
            </div>
          </div>
        </section>

        <section className="section alt" id="faq">
          <div className="container" style={{ maxWidth: 860 }}>
            <div className="section-head">
              <h2>Questions</h2>
            </div>
            <div className="faq">
              <details>
                <summary>Are the training messages safe?</summary>
                <p>Yes. Every simulated message is fictional and lives only inside PhishProof. Links in training are never clickable; you can only inspect where they would go.</p>
              </details>
              <details>
                <summary>What happens to messages I paste into the checker?</summary>
                <p>They&apos;re sent to our AI provider for analysis and then discarded. PhishProof keeps only the verdict and risk score so you can see your history. Organizers never see what you check.</p>
              </details>
              <details>
                <summary>What can organizers see?</summary>
                <p>Members&apos; training sessions, scores, which scam types they miss, and lesson progress. Nothing else about their accounts.</p>
              </details>
              <details>
                <summary>Who is PhishProof for?</summary>
                <p>College student organizations first, because clubs collect dues, publish officer names and recruit new members every semester, which is exactly what scammers exploit. It works just as well for small businesses and teams.</p>
              </details>
              <details>
                <summary>Can I cancel a paid plan?</summary>
                <p>Anytime, from your account page. Payments are handled by Stripe; PhishProof never sees your card number.</p>
              </details>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
