import { useState, type FormEvent } from 'react';
import { motion } from 'framer-motion';
import { ArrowRight, CheckCircle2, Cpu, Layers, Send, ShieldCheck } from 'lucide-react';

export function ContactAndFooterSection() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState('Vehicle Owner');
  const [message, setMessage] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim() || !message.trim()) return;
    setSubmitted(true);
  };

  return (
    <>
      {/* Necessary Project Details & Contact Form Section */}
      <section
        id="support"
        className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20"
        aria-label="Project details and contact form"
      >
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Left: Necessary Technical & Simulator Details */}
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.45 }}
            className="flex flex-col justify-between gap-6 lg:col-span-5"
          >
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-[#087d80]">
                System Specifications
              </span>
              <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-[#062f3d] sm:text-3xl">
                Necessary project details.
              </h2>
              <p className="mt-2.5 text-sm leading-relaxed text-[#55737c]">
                Key hardware, software, and demonstration scope details for the SafeRide vehicle
                safety platform.
              </p>
            </div>

            <div className="space-y-4">
              <motion.div
                whileHover={{ y: -4, scale: 1.01 }}
                transition={{ type: 'spring', stiffness: 340, damping: 24 }}
                className="rounded-2xl border border-[#b9d3d7] bg-[#e2eff0] p-5 shadow-sr-card transition-colors hover:border-[#087d80] hover:shadow-sr-elevated"
              >
                <div className="flex items-center gap-2.5 text-sm font-bold text-[#062f3d]">
                  <Cpu className="h-4 w-4 text-[#087d80]" />
                  <span>Hardware &amp; Sensor Suite</span>
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-[#55737c]">
                  On-board computerized chip paired with MQ-3 alcohol gas sensor, MPU6050 6-axis
                  IMU, DHT11 temperature/humidity sensor, NEO-6M GPS, OLED status display, and
                  safety relay logic.
                </p>
              </motion.div>

              <motion.div
                whileHover={{ y: -4, scale: 1.01 }}
                transition={{ type: 'spring', stiffness: 340, damping: 24 }}
                className="rounded-2xl border border-[#b9d3d7] bg-[#e2eff0] p-5 shadow-sr-card transition-colors hover:border-[#087d80] hover:shadow-sr-elevated"
              >
                <div className="flex items-center gap-2.5 text-sm font-bold text-[#062f3d]">
                  <Layers className="h-4 w-4 text-[#087d80]" />
                  <span>Software &amp; Access Architecture</span>
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-[#55737c]">
                  FastAPI REST &amp; WebSocket backend with deterministic risk evaluation, SQLite /
                  PostgreSQL storage, and role-separated Owner &amp; Driver React dashboards.
                </p>
              </motion.div>

              <div className="rounded-2xl border border-[#b9d3d7] bg-[#cfe0e3]/80 p-4 text-xs leading-relaxed text-[#123744]">
                <strong className="text-[#062f3d]">Simulator Notice:</strong> This landing page
                uses local 3D visuals and simulated telemetry for interactive demonstration only.
                Steering-wheel and infotainment visuals represent proposed integration concepts.
              </div>
            </div>
          </motion.div>

          {/* Right: Contact / Inquiry Form */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.45, delay: 0.08 }}
            className="rounded-3xl border border-[#b9d3d7] bg-[#e2eff0] p-6 shadow-sr-elevated sm:p-8 lg:col-span-7"
          >
            <h3 className="text-xl font-extrabold text-[#062f3d]">Get in touch</h3>
            <p className="mt-1 text-xs text-[#55737c] sm:text-sm">
              Have questions about the SafeRide architecture or simulator? Send a demonstration
              inquiry below.
            </p>

            {submitted ? (
              <div className="mt-6 rounded-2xl border border-[#16865f]/40 bg-[#16865f]/10 p-6 text-center">
                <CheckCircle2 className="mx-auto h-8 w-8 text-[#16865f]" />
                <h4 className="mt-3 text-base font-bold text-[#062f3d]">
                  Inquiry Recorded (Demo Mode)
                </h4>
                <p className="mt-1 text-xs text-[#123744]">
                  Thank you, {name}. Because this simulator runs standalone without a backend, no
                  external email was transmitted.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSubmitted(false);
                    setName('');
                    setEmail('');
                    setMessage('');
                  }}
                  className="mt-4 rounded-xl bg-[#062f3d] px-4 py-2 text-xs font-bold text-[#e2eff0] hover:bg-[#087d80]"
                >
                  Send another message
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="mt-6 space-y-4">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="contact-name"
                      className="block text-xs font-bold uppercase tracking-wider text-[#55737c]"
                    >
                      Full Name
                    </label>
                    <input
                      id="contact-name"
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Enter your name"
                      className="mt-1.5 w-full rounded-xl border border-[#b9d3d7] bg-[#cfe0e3]/60 px-3.5 py-2.5 text-sm text-[#123744] placeholder:text-[#55737c]/70 focus:border-[#087d80] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="contact-email"
                      className="block text-xs font-bold uppercase tracking-wider text-[#55737c]"
                    >
                      Email Address
                    </label>
                    <input
                      id="contact-email"
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="mt-1.5 w-full rounded-xl border border-[#b9d3d7] bg-[#cfe0e3]/60 px-3.5 py-2.5 text-sm text-[#123744] placeholder:text-[#55737c]/70 focus:border-[#087d80] focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="contact-role"
                    className="block text-xs font-bold uppercase tracking-wider text-[#55737c]"
                  >
                    Interest Area
                  </label>
                  <select
                    id="contact-role"
                    value={role}
                    onChange={(e) => setRole(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-[#b9d3d7] bg-[#cfe0e3]/60 px-3.5 py-2.5 text-sm text-[#123744] focus:border-[#087d80] focus:outline-none"
                  >
                    <option value="Vehicle Owner">Vehicle Owner</option>
                    <option value="Fleet Operator">Fleet Operator</option>
                    <option value="Hardware / IoT Integration">Hardware / IoT Integration</option>
                    <option value="Academic / Project Review">Academic / Project Review</option>
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="contact-message"
                    className="block text-xs font-bold uppercase tracking-wider text-[#55737c]"
                  >
                    Message
                  </label>
                  <textarea
                    id="contact-message"
                    rows={4}
                    required
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Share your questions or feedback about SafeRide..."
                    className="mt-1.5 w-full rounded-xl border border-[#b9d3d7] bg-[#cfe0e3]/60 px-3.5 py-2.5 text-sm text-[#123744] placeholder:text-[#55737c]/70 focus:border-[#087d80] focus:outline-none"
                  />
                </div>

                <button
                  type="submit"
                  className="inline-flex items-center gap-2 rounded-xl bg-[#062f3d] px-6 py-3 text-sm font-bold text-[#e2eff0] transition-colors hover:bg-[#087d80]"
                >
                  <Send className="h-4 w-4" />
                  Submit Inquiry
                </button>
              </form>
            )}
          </motion.div>
        </div>

        {/* Final CTA Banner */}
        <motion.div
          initial={{ opacity: 0, y: 24, scale: 0.98 }}
          whileInView={{ opacity: 1, y: 0, scale: 1 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.5 }}
          className="mt-14 overflow-hidden rounded-3xl border border-[#0b475a] bg-[#062f3d] px-6 py-12 text-center shadow-sr-elevated sm:px-12"
        >
          <div className="mx-auto max-w-2xl">
            <h2 className="text-2xl font-extrabold tracking-tight text-[#e2eff0] sm:text-4xl">
              Stay connected. Stay aware.
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[#b9d3d7] sm:text-base">
              Explore how SafeRide brings vehicle monitoring and connected safety information
              together.
            </p>
            <div className="mt-6 flex justify-center">
              <motion.a
                href="#experience-3d"
                whileHover={{ y: -2, scale: 1.03 }}
                whileTap={{ scale: 0.97 }}
                className="inline-flex items-center gap-2 rounded-xl bg-[#087d80] px-6 py-3 text-sm font-bold text-[#e2eff0] transition-colors hover:bg-[#0a9194]"
              >
                Explore SafeRide
                <ArrowRight className="h-4 w-4" />
              </motion.a>
            </div>
          </div>
        </motion.div>
      </section>

      {/* Footer */}
      <footer className="border-t border-[#b9d3d7] bg-[#e2eff0]/90">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-6 px-4 py-9 sm:px-6 md:flex-row md:items-center lg:px-8">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#062f3d] text-[#e2eff0]">
              <ShieldCheck className="h-4 w-4 text-[#49b8bb]" />
            </div>
            <div>
              <span className="text-sm font-bold text-[#062f3d]">SafeRide</span>
              <p className="text-xs text-[#55737c]">
                Interactive Landing Experience Simulator • Standalone Demo
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-6 text-sm font-medium text-[#123744]">
            <a href="#home" className="hover:text-[#087d80]">
              Home
            </a>
            <a href="#product" className="hover:text-[#087d80]">
              Product
            </a>
            <a href="#experience-3d" className="hover:text-[#087d80]">
              3D Experience
            </a>
            <a href="#how-it-works" className="hover:text-[#087d80]">
              How It Works
            </a>
            <a href="#support" className="hover:text-[#087d80]">
              Contact
            </a>
            <a href="#privacy" onClick={(e) => e.preventDefault()} className="text-[#55737c] hover:text-[#087d80]">
              Privacy
            </a>
          </div>
        </div>
      </footer>
    </>
  );
}
