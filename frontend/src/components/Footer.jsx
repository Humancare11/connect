import React from "react";
import "./footer.css";

import {
  FaLinkedinIn,
  FaFacebookF,
  FaYoutube,
  FaInstagram,
  FaMapMarkerAlt,
  FaPhoneAlt,
  FaEnvelope,
} from "react-icons/fa";

import { FaThreads } from "react-icons/fa6";
import { FaXTwitter } from "react-icons/fa6";
// import logo from "../assets/final-footer-logo.webp";
import logo from "../assets/HCC_FInal_logo-1.webp";
import legit from "../assets/legitscript.png";
import { Link } from "react-router-dom";

export default function Footer() {
  return (
    <footer className="footer">
      {/* MAIN GRID */}
      <div className="footer-container">
        {/* BRAND SECTION */}
        <div className="footer-brand">
          <Link to="/" className="footer-logo-link">
            <img
              src={logo}
              alt="Humancare Connect Logo"
              className="footer-logo-full"
              width="600"
              height="600"
              loading="lazy"
              decoding="async"
            />
          </Link>

          {/* <p className="footer-tagline">
            Connecting patients with trusted healthcare professionals anytime
            through secure and affordable digital healthcare solutions.
          </p> */}

          {/* COMPLIANCE BADGES */}

          {/* CONTACT DETAILS — blended into footer background */}
          <div className="footer-contact-list">
            <div className="footer-contact-item">
              <span className="footer-contact-icon">
                <FaMapMarkerAlt />
              </span>
              <span className="footer-contact-text">
                <a href="https://maps.app.goo.gl/aWhXUTTm8uUhstgs9">
                  4 Peddlers Row, 1091 Newark,
                  <br />
                  DE 19702, USA
                </a>
              </span>
            </div>

            <div className="footer-contact-item">
              <span className="footer-contact-icon">
                <FaPhoneAlt />
              </span>
              <a href="tel:+13023039993" className="footer-contact-text">
                +1 (302) 303-9993
              </a>
            </div>

            <div className="footer-contact-item">
              <span className="footer-contact-icon">
                <FaEnvelope />
              </span>
              <a
                href="mailto:support@humancareconnect.co"
                className="footer-contact-text"
              >
                support@humancareconnect.co
              </a>
            </div>
            <div>
              <a
                href="https://www.legitscript.com/websites/?checker_keywords=humancareconnect.co"
                target="_blank"
                rel="noopener noreferrer"
                title="Verify LegitScript Approval for www.humancareconnect.co"
              >
                <img
                  src="https://static.legitscript.com/seals/51191758.png"
                  alt="Verify Approval for www.humancareconnect.co"
                  className="legit-logo"
                  width="73"
                  height="79"
                  loading="lazy"
                  decoding="async"
                />
              </a>
            </div>
          </div>
        </div>

        {/* PLATFORM */}
        <div className="footer-col">
          <h5>Navigation </h5>
          <a href="/about-us">About Us</a>
          <Link to="/appointment-booking" data-source="footer">
            Book Appointment
          </Link>
          <a href="/corporates">Corporates</a>
          <a href="/blogs">Blogs</a>
        </div>

        {/* Services Quick Links */}
        <div className="footer-col">
          <h5>Services </h5>
          <a href="/online-prescription-refills">Online Prescription Refill</a>
          {/* <Link
            to="/appointment-booking"
            state={{ tab: "spec" }}
            data-source="footer"
          >
            Online Doctor Consultation
          </Link> */}
          <a href="/doctors-note-sick-notes">Doctor's Notes & Sick Notes</a>
          <a href="/lab-requisitions"> Lab Requisition </a>
          <a href="/fit-to-fly-certificate">Fit to Fly Certifications</a>
          <a href="/online-second-medical-opinion">
            Online Second Medical Opinion{" "}
          </a>
          <a href="/chronic-care-management">Chronic Care Management </a>
        </div>

        {/* Services Quick Links */}
        <div className="footer-col">
          <h5>Legal & Company Compliance</h5>
          <a href="/refund-cancellation-policy">Refund & Cancellation Policy</a>
          <a href="/provider-terms-of-service">Provider Terms of Service</a>
          <a href="/privacy-policy">Privacy Policy</a>
          <a href="/terms-of-service">Terms of Service</a>
          <a href="/hipaa-notice-of-privacy-practices">
            Notice of Privacy Practices
          </a>
          <a href="/california-privacy-rights-notice">
            California Privacy Rights Notice
          </a>
          <a href="/cookie-policy">Cookie Policy</a>
          <a href="/accessibility-statement">Accessibility Statement</a>
          <a href="/account-deletion-policy">Account Deletion Policy</a>
        </div>

        {/* SUPPORT */}
        <div className="footer-col">
          <h5>Support</h5>
          <a href="/doctor-login">Doctor Login</a>
          {/* <a href="#">Help Center</a> */}
          <a href="/support-center">Support Center</a>
          <a href="/career">Careers</a>
          <a href="/contact-us">Contact Us</a>
        </div>
      </div>

      {/* WATERMARK */}
      <div className="footer-watermark-wrap" aria-hidden="true">
        <div className="footer-bg-text">HUMANCARE CONNECT</div>
      </div>

      {/* FOOTER BOTTOM */}
      <div className="footer-bottom">
        <span>
          © 2026 Humancare Connect, Inc. ·{" "}
          <a href="https://db-ip.com" target="_blank" rel="noopener noreferrer">
            IP Geolocation by DB-IP
          </a>
        </span>

        <div className="footer-socials">
          <a
            href="https://x.com/HCCofficial_"
            className="soc-btn"
            aria-label="X / Twitter"
            target="_blank"
            rel="noopener noreferrer"
          >
            <FaXTwitter />
          </a>
          <a
            href="https://www.linkedin.com/company/122144245"
            className="soc-btn"
            aria-label="LinkedIn"
            target="_blank"
            rel="noopener noreferrer"
          >
            <FaLinkedinIn />
          </a>
          <a
            href="https://www.youtube.com/@HumancareConnect"
            className="soc-btn"
            aria-label="YouTube"
            target="_blank"
            rel="noopener noreferrer"
          >
            <FaYoutube />
          </a>
          <a
            href="https://www.facebook.com/profile.php?id=61589783051065"
            className="soc-btn"
            aria-label="Facebook"
            target="_blank"
            rel="noopener noreferrer"
          >
            <FaFacebookF />
          </a>
          <a
            href="https://www.instagram.com/humancareconnect/"
            className="soc-btn"
            aria-label="Instagram"
            target="_blank"
            rel="noopener noreferrer"
          >
            <FaInstagram />
          </a>
          <a
            href="https://www.threads.com/@humancareconnect"
            className="soc-btn"
            aria-label="Threads"
            target="_blank"
            rel="noopener noreferrer"
          >
            <FaThreads />
          </a>
        </div>
      </div>
    </footer>
  );
}
