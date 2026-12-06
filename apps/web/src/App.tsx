
import { useState } from "react";
import "./App.css";

const APPLICATION_API = "http://localhost:4001";
const EXAM_API = "http://localhost:4002";

type Allocation = {
  allocationId: string;
  candidateId: string;
  centre: { name: string; address: string };
  exam: {
    code: string;
    date: string;
    shiftNumber: number;
    startTime: string;
    endTime: string;
  };
  seatNumber: number;
};

function App() {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [examCode, setExamCode] = useState("PARIKSHA-2026");
  const [candidateId, setCandidateId] = useState("");
  const [allocation, setAllocation] = useState<Allocation | null>(null);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [activeTab, setActiveTab] = useState("apply");

  async function lookupAllocation(id: string) {
    const response = await fetch(
      `${EXAM_API}/api/allocations/${encodeURIComponent(id)}`
    );

    if (response.status === 404) {
      return null;
    }

    if (!response.ok) {
      throw new Error("Unable to retrieve examination allocation.");
    }

    const data = await response.json();
    return data.allocation as Allocation;
  }

  async function handleApplication(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError("");
    setMessage("");
    setAllocation(null);

    try {
      const response = await fetch(`${APPLICATION_API}/api/applications`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fullName, email, phone, examCode })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Application submission failed.");
      }

      const id = data.application.candidateId;
      setCandidateId(id);
      setMessage("Application submitted successfully. Checking seat allocation...");

      // Allocation happens asynchronously through RabbitMQ.
      let result: Allocation | null = null;

      for (let attempt = 0; attempt < 10; attempt++) {
        await new Promise((resolve) => setTimeout(resolve, 1500));
        result = await lookupAllocation(id);
        if (result) break;
      }

      if (result) {
        setAllocation(result);
        setMessage("Your application and seat allocation are confirmed.");
        setActiveTab("admit");
      } else {
        setMessage(
          "Application submitted. Your allocation is still processing. Save your Candidate ID and check again shortly."
        );
        setActiveTab("status");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }

  async function handleLookup(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError("");
    setMessage("");
    setAllocation(null);

    try {
      if (!candidateId.trim()) {
        throw new Error("Enter your Candidate ID.");
      }

      const result = await lookupAllocation(candidateId.trim());

      if (!result) {
        setMessage("No seat allocation found yet. Please check again later.");
      } else {
        setAllocation(result);
        setMessage("Your examination allocation was found.");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to look up allocation.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <a className="brand" href="/">
          <span className="brand-mark">P</span>
          <span>Pariksha<span className="brand-light">Hub</span></span>
        </a>
        <span className="topbar-tag">EXAMINATION PORTAL</span>
      </header>

      <main>
        <section className="hero">
          <div className="hero-copy">
            <span className="eyebrow">SIMPLE · SECURE · TRANSPARENT</span>
            <h1>Your examination journey, <span>all in one place.</span></h1>
            <p>
              Apply for your examination, track your application and
              access your examination centre and seat details.
            </p>
            <div className="hero-points">
              <span>✓ Online application</span>
              <span>✓ Seat allocation tracking</span>
              <span>✓ Admit card details</span>
            </div>
          </div>
          <div className="hero-art" aria-hidden="true">
            <div className="art-circle circle-one" />
            <div className="art-circle circle-two" />
            <div className="document-card">
              <div className="doc-icon">✦</div>
              <div className="doc-line long" />
              <div className="doc-line medium" />
              <div className="doc-line short" />
              <div className="doc-check">✓</div>
            </div>
            <span className="art-caption">Your next step starts here</span>
          </div>
        </section>

        <section className="portal-section">
          <div className="section-heading">
            <div>
              <span className="eyebrow">CANDIDATE SERVICES</span>
              <h2>Candidate portal</h2>
            </div>
            <span className="exam-chip">PARIKSHA 2026</span>
          </div>

          <div className="portal-card">
            <nav className="tabs">
              <button
                className={activeTab === "apply" ? "tab active" : "tab"}
                onClick={() => setActiveTab("apply")}
                type="button"
              >
                Apply now
              </button>
              <button
                className={activeTab === "status" ? "tab active" : "tab"}
                onClick={() => setActiveTab("status")}
                type="button"
              >
                Track application
              </button>
              <button
                className={activeTab === "admit" ? "tab active" : "tab"}
                onClick={() => setActiveTab("admit")}
                type="button"
              >
                Admit card
              </button>
            </nav>

            {activeTab === "apply" && (
              <div className="form-panel">
                <div className="panel-heading">
                  <h3>Examination application</h3>
                  <p>Enter your details to submit your application.</p>
                </div>

                <form onSubmit={handleApplication} className="application-form">
                  <label>
                    Full name
                    <input
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Enter your full name"
                      minLength={2}
                      maxLength={100}
                      required
                    />
                  </label>
                  <label>
                    Email address
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      required
                    />
                  </label>
                  <label>
                    Phone number
                    <input
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="10-digit phone number"
                      minLength={10}
                      maxLength={15}
                      required
                    />
                  </label>
                  <label>
                    Examination code
                    <input
                      value={examCode}
                      onChange={(e) => setExamCode(e.target.value)}
                      required
                    />
                  </label>
                  <div className="fee-note">
                    <span>Application fee</span>
                    <strong>₹500</strong>
                    <small>Demo application flow — payment gateway is not connected.</small>
                  </div>
                  <button className="primary-button" disabled={loading}>
                    {loading ? "Submitting..." : "Submit application →"}
                  </button>
                </form>
              </div>
            )}

            {activeTab === "status" && (
              <div className="form-panel">
                <div className="panel-heading">
                  <h3>Track your application</h3>
                  <p>Enter the Candidate ID received after application submission.</p>
                </div>
                <form onSubmit={handleLookup} className="lookup-form">
                  <label>
                    Candidate ID
                    <input
                      value={candidateId}
                      onChange={(e) => setCandidateId(e.target.value)}
                      placeholder="Paste your candidate UUID"
                      required
                    />
                  </label>
                  <button className="primary-button" disabled={loading}>
                    {loading ? "Checking..." : "Find my allocation →"}
                  </button>
                </form>
              </div>
            )}

            {activeTab === "admit" && (
              <div className="form-panel">
                <div className="panel-heading">
                  <h3>Admit card details</h3>
                  <p>Look up your allocation to view your examination details.</p>
                </div>
                {!allocation ? (
                  <form onSubmit={handleLookup} className="lookup-form">
                    <label>
                      Candidate ID
                      <input
                        value={candidateId}
                        onChange={(e) => setCandidateId(e.target.value)}
                        placeholder="Paste your candidate UUID"
                        required
                      />
                    </label>
                    <button className="primary-button" disabled={loading}>
                      {loading ? "Loading..." : "View admit card →"}
                    </button>
                  </form>
                ) : (
                  <div className="admit-card">
                    <div className="admit-header">
                      <div>
                        <span className="eyebrow">PARIKSHAHUB · 2026</span>
                        <h3>Examination admit card</h3>
                      </div>
                      <span className="verified">✓ Allocated</span>
                    </div>
                    <div className="admit-grid">
                      <div>
                        <small>Candidate ID</small>
                        <strong className="id-value">{allocation.candidateId}</strong>
                      </div>
                      <div>
                        <small>Examination</small>
                        <strong>{allocation.exam.code}</strong>
                      </div>
                      <div>
                        <small>Examination date</small>
                        <strong>{new Date(allocation.exam.date).toLocaleDateString("en-IN")}</strong>
                      </div>
                      <div>
                        <small>Shift</small>
                        <strong>{allocation.exam.shiftNumber}</strong>
                      </div>
                      <div>
                        <small>Reporting / shift time</small>
                        <strong>{allocation.exam.startTime} – {allocation.exam.endTime}</strong>
                      </div>
                      <div>
                        <small>Examination centre</small>
                        <strong>{allocation.centre.name}</strong>
                      </div>
                      <div>
                        <small>Centre address</small>
                        <strong>{allocation.centre.address}</strong>
                      </div>
                      <div className="seat-highlight">
                        <small>Seat number</small>
                        <strong>{allocation.seatNumber}</strong>
                      </div>
                    </div>
                    <p className="admit-note">
                      This is an allocation summary from the demonstration system,
                      not an official downloadable admit card. QR verification
                      and candidate identity checks are not implemented yet.
                    </p>
                    <button className="secondary-button" onClick={() => window.print()}>
                      Print this page
                    </button>
                  </div>
                )}
              </div>
            )}

            {message && <div className="feedback success-message">{message}</div>}
            {error && <div className="feedback error-message">{error}</div>}
          </div>
        </section>
      </main>

      <footer>
        <span>© 2026 ParikshaHub</span>
        <span>Candidate Examination Portal</span>
      </footer>
    </div>
  );
}

export default App;
