/* ============================================================
   G-MAILMAN - EMAIL TEMPLATES & LAYOUT PRESETS
   Generic, email-client-friendly HTML. Every sample uses the
   {{name}} personalization token and bundled SVG artwork.
   ============================================================ */
(function () {
  'use strict';

  const GM = (window.GM = window.GM || {});
  const A = GM.assets;
  const ONERR = GM.IMG_ONERROR;

  const SANS = "-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif";
  const SERIF = "Georgia,'Times New Roman',serif";

  /* Shared outer wrapper for card-style templates */
  function shell(inner, opts) {
    const o = opts || {};
    const bg = o.outerBg || '#ffffff';
    const cardBg = o.cardBg || '#f6f6f7';
    const border = o.border || '#e5e5e5';
    const top = o.top || '#CA3535';
    const font = o.font || SANS;
    return (
      `<div style="margin:0; padding:20px 10px; background-color:${bg}; font-family:${font}; color:#171717;">` +
        `<table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" style="max-width:600px; margin:0 auto; background-color:${cardBg}; border:1px solid ${border}; border-radius:16px; border-collapse:separate;">` +
          `<tr><td style="padding:24px 24px 22px 24px; border-top:3px solid ${top}; border-radius:16px 16px 0 0;">` +
            inner +
          `</td></tr>` +
        `</table>` +
      `</div>`
    );
  }

  GM.SAMPLE_TEMPLATES = {
    launch: {
      label: 'Launch Invitation',
      desc: 'Hero banner + personalized greeting + RSVP button',
      subject: "You're Invited: Launch Night",
      html: shell(
        `<table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%">` +
          `<tr><td align="center" style="padding-bottom:18px;"><img src="${A.bannerWide}" alt="Email header banner" width="552" style="width:100%; max-width:552px; border-radius:10px; display:block;"${ONERR}></td></tr>` +
          `<tr><td align="center" style="padding-bottom:10px;"><h1 style="margin:0; font-size:27px; line-height:1.25; font-weight:800; color:#171717;">Hi {{name}}, you're invited!</h1></td></tr>` +
          `<tr><td style="padding-bottom:8px;">` +
            `<p style="margin:0 0 14px 0; font-size:15px; line-height:1.65; color:#404040;">We are launching something new and we would love for you to be there. Join us for an evening of announcements, live demos, and a first look at what we have been building.</p>` +
            `<p style="margin:0 0 14px 0; font-size:15px; line-height:1.65; color:#404040;">Save the date: <strong>Friday, 7:00 PM</strong> at <strong>Northstar Hall</strong>. Doors open thirty minutes early for registration and networking.</p>` +
            `<p style="margin:0 0 22px 0; font-size:15px; line-height:1.65; color:#404040;">We hope you can make it, <strong>{{name}}</strong>!</p>` +
          `</td></tr>` +
          `<tr><td align="center"><a href="https://example.com/rsvp" target="_blank" data-gm-cta="1" style="display:inline-block; background-color:#CA3535; color:#ffffff; font-size:14px; font-weight:700; letter-spacing:0.6px; text-decoration:none; padding:13px 30px; border-radius:8px;">RSVP Now →</a></td></tr>` +
        `</table>`,
        { top: '#CA3535' }
      ),
    },

    newsletter: {
      label: 'Monthly Newsletter',
      desc: 'Header, intro banner, two-column updates & footer',
      subject: 'Your Monthly Update Is Here',
      html:
        `<div style="margin:0; padding:20px 10px; background-color:#ffffff; font-family:${SANS}; color:#171717;">` +
          `<table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" style="max-width:600px; margin:0 auto; background-color:#f6f6f7; border:1px solid #e5e5e5; border-radius:16px; border-collapse:separate;">` +
            `<tr><td style="padding:20px 20px 4px 20px;"><img src="${A.bannerWide}" alt="Email header banner" width="560" style="width:100%; max-width:560px; border-radius:10px; display:block;"${ONERR}></td></tr>` +
            `<tr><td align="center" style="padding:16px 24px 6px 24px;">` +
              `<h1 style="margin:0 0 10px 0; font-size:26px; line-height:1.25; font-weight:800; color:#171717;">Hello {{name}}!</h1>` +
              `<p style="margin:0; font-size:14px; line-height:1.65; color:#525252;">Here is your monthly digest of product news, community highlights, and upcoming dates, all in one quick read.</p>` +
            `</td></tr>` +
            `<tr><td align="center" style="padding:16px 20px 4px 20px;"><img src="${A.bannerIntro}" alt="News and updates" width="560" style="width:100%; max-width:560px; border-radius:10px; display:block;"${ONERR}></td></tr>` +
            `<tr><td style="padding:22px 8px 6px 8px;">` +
              `<h2 style="margin:0 0 10px 0; font-size:21px; font-weight:800; color:#171717; text-align:center;">Key updates</h2>` +
              `<table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%"><tr>` +
                `<td valign="top" width="50%" style="padding:0 8px 0 0;">` +
                  `<table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" style="background-color:#ffffff; border:1px solid #e5e5e5; border-radius:12px; border-collapse:separate;">` +
                    `<tr><td style="padding:12px 12px 4px 12px;"><img src="${A.cardA}" alt="Update one" width="250" style="width:100%; border-radius:8px; display:block;"${ONERR}></td></tr>` +
                    `<tr><td style="padding:6px 14px 14px 14px;"><h3 style="margin:0 0 6px 0; font-size:15px; font-weight:800; color:#171717;">Product Update</h3><p style="margin:0 0 10px 0; font-size:12.5px; line-height:1.55; color:#6b7280;">A short summary of the newest feature or improvement goes here.</p><a href="https://example.com/updates" target="_blank" style="font-size:12px; font-weight:700; color:#CA3535; text-decoration:none;">Read more →</a></td></tr>` +
                  `</table>` +
                `</td>` +
                `<td valign="top" width="50%" style="padding:0 0 0 8px;">` +
                  `<table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" style="background-color:#ffffff; border:1px solid #e5e5e5; border-radius:12px; border-collapse:separate;">` +
                    `<tr><td style="padding:12px 12px 4px 12px;"><img src="${A.cardB}" alt="Update two" width="250" style="width:100%; border-radius:8px; display:block;"${ONERR}></td></tr>` +
                    `<tr><td style="padding:6px 14px 14px 14px;"><h3 style="margin:0 0 6px 0; font-size:15px; font-weight:800; color:#171717;">Community Spotlight</h3><p style="margin:0 0 10px 0; font-size:12.5px; line-height:1.55; color:#6b7280;">Celebrate a member milestone, partner, or story from the community.</p><a href="https://example.com/community" target="_blank" style="font-size:12px; font-weight:700; color:#CA3535; text-decoration:none;">Meet the community →</a></td></tr>` +
                  `</table>` +
                `</td>` +
              `</tr></table>` +
            `</td></tr>` +
            `<tr><td align="center" style="padding:14px 20px 20px 20px;"><img src="${A.footerStrip}" alt="Email footer" width="560" style="width:100%; max-width:560px; border-radius:10px; display:block;"${ONERR}></td></tr>` +
          `</table>` +
        `</div>`,
    },

    blank: {
      label: 'Blank / Custom Message',
      desc: 'Start fresh with a neutral card and {{name}} greeting',
      subject: 'A quick update for you',
      html: shell(
        `<h1 style="margin:0 0 14px 0; font-size:25px; line-height:1.25; font-weight:800; color:#171717;">Hello, {{name}}!</h1>` +
        `<p style="margin:0 0 14px 0; font-size:15px; line-height:1.65; color:#404040;">Start typing your message here. Highlight text to <strong>bold</strong> or <em>italicize</em> it, paste images directly with <strong>Ctrl+V</strong>, or click <strong>+ Button</strong> to add a form link.</p>` +
        `<p style="margin:0 0 20px 0; font-size:15px; line-height:1.65; color:#404040;">You can personalize every email with the <code>{{name}}</code> placeholder. It is replaced automatically for each recipient.</p>` +
        `<p style="margin:0; font-size:14px; font-weight:700; color:#171717;">Best regards,<br /><span style="color:#CA3535;">Your Name</span></p>`
      ),
    },

    announcement: {
      label: 'Official Announcement',
      desc: 'Bold header card, key details & action button',
      subject: 'Important Announcement',
      html:
        `<div style="margin:0; padding:20px 10px; background-color:#ffffff; font-family:${SANS}; color:#171717;">` +
          `<table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" style="max-width:600px; margin:0 auto; border:1px solid #e5e5e5; border-radius:16px; border-collapse:separate; overflow:hidden;">` +
            `<tr><td style="background-color:#171717; border-top:4px solid #CA3535; padding:28px 26px 24px 26px; border-radius:16px 16px 0 0;">` +
              `<div style="font-size:11px; letter-spacing:2.6px; font-weight:700; color:#E7A2A2;">NOTICE</div>` +
              `<h1 style="margin:10px 0 0 0; font-size:27px; line-height:1.2; color:#ffffff;">Official Announcement</h1>` +
            `</td></tr>` +
            `<tr><td style="padding:26px 26px 28px 26px; background-color:#f6f6f7;">` +
              `<p style="margin:0 0 14px 0; font-size:16px; font-weight:700; color:#171717;">Hello, {{name}}!</p>` +
              `<p style="margin:0 0 14px 0; font-size:15px; line-height:1.65; color:#404040;">Write the main announcement here. Keep the most important date, venue, and instruction in the first two sentences so readers can scan quickly.</p>` +
              `<div style="background-color:#ffffff; border-left:4px solid #CA3535; border-radius:8px; padding:14px 16px; margin:0 0 18px 0;"><p style="margin:0; font-size:14px; line-height:1.6; color:#262626;"><strong>Important:</strong> Add the deadline, requirements, or reminder here.</p></div>` +
              `<p style="margin:0 0 22px 0; font-size:15px; line-height:1.65; color:#404040;">Thank you for your continued support.</p>` +
              `<div style="text-align:center;"><a href="https://example.com/details" target="_blank" style="display:inline-block; background-color:#CA3535; color:#ffffff; font-size:14px; font-weight:700; text-decoration:none; padding:12px 28px; border-radius:8px;">View Details →</a></div>` +
            `</td></tr>` +
          `</table>` +
        `</div>`,
    },

    thankyou: {
      label: 'Thank You Card',
      desc: 'Warm appreciation note with centered layout',
      subject: 'Thank You!',
      html: shell(
        `<div style="text-align:center;">` +
          `<div style="display:inline-block; background-color:#CA3535; color:#ffffff; font-size:11px; font-weight:700; letter-spacing:2px; padding:5px 13px; border-radius:6px;">THANK YOU</div>` +
          `<h1 style="margin:16px 0 10px 0; font-size:29px; line-height:1.2; font-weight:800; color:#171717;">Thank you, {{name}}!</h1>` +
          `<p style="margin:0 auto 20px auto; max-width:460px; font-size:15px; line-height:1.7; color:#525252;">Your time, energy, and support made this possible. We are grateful to have you with us and we look forward to what comes next.</p>` +
          `<div style="display:inline-block; background-color:#ffffff; color:#171717; border:1px solid #e5e5e5; padding:9px 20px; font-size:12px; font-weight:700; letter-spacing:1px;">WE APPRECIATE YOU</div>` +
        `</div>`,
        { top: '#171717' }
      ),
    },

    recruitment: {
      label: 'Recruitment Call',
      desc: 'Role highlights, benefits list & application CTA',
      subject: 'Applications Are Now Open',
      html: shell(
        `<div style="display:inline-block; background-color:#CA3535; color:#ffffff; font-size:11px; font-weight:700; letter-spacing:2px; padding:5px 12px; border-radius:6px;">APPLICATIONS OPEN</div>` +
        `<h1 style="margin:14px 0 10px 0; font-size:27px; line-height:1.22; font-weight:800; color:#171717;">Join the team, {{name}}!</h1>` +
        `<p style="margin:0 0 14px 0; font-size:15px; line-height:1.65; color:#404040;">We are looking for passionate people who want to grow professionally, build real projects, and give back to the community.</p>` +
        `<ul style="margin:0 0 20px 0; padding-left:20px; font-size:14px; line-height:1.85; color:#404040;">` +
          `<li>Hands-on workshops and mentorship</li>` +
          `<li>Networking with alumni and industry partners</li>` +
          `<li>A supportive community that grows together</li>` +
        `</ul>` +
        `<div style="text-align:center;"><a href="https://example.com/apply" target="_blank" style="display:inline-block; background-color:#171717; color:#ffffff; font-size:14px; font-weight:700; text-decoration:none; padding:12px 28px; border-radius:8px;">Apply Now →</a></div>`
      ),
    },

    eventInvite: {
      label: 'Event Invitation & Agenda',
      desc: 'Banner header, schedule details & RSVP button',
      subject: "You're Invited: Community Meetup",
      html:
        `<div style="margin:0; padding:20px 10px; background-color:#ffffff; font-family:${SANS}; color:#171717;">` +
          `<table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" style="max-width:600px; margin:0 auto; background-color:#f6f6f7; border:1px solid #e5e5e5; border-radius:16px; border-collapse:separate;">` +
            `<tr><td style="padding:0;"><img src="${A.bannerIntro}" alt="Community meetup banner" width="600" style="width:100%; max-width:598px; border-radius:15px 15px 0 0; display:block;"${ONERR}></td></tr>` +
            `<tr><td style="padding:24px 26px 26px 26px;">` +
              `<p style="margin:0 0 14px 0; font-size:15px; line-height:1.65; color:#404040;"><strong>Welcome, {{name}}!</strong> Join us as we share our plans, introduce the team, and open the floor for questions and ideas.</p>` +
              `<table role="presentation" width="100%" cellpadding="10" cellspacing="0" style="background-color:#ffffff; border:1px solid #e5e5e5; border-radius:10px; margin-bottom:20px; font-size:14px; color:#404040; border-collapse:separate;">` +
                `<tr><td style="border-bottom:1px solid #efefef;"><strong>Date:</strong> Saturday, March 14</td></tr>` +
                `<tr><td style="border-bottom:1px solid #efefef;"><strong>Time:</strong> 6:30 PM to 8:30 PM</td></tr>` +
                `<tr><td><strong>Venue:</strong> Northstar Hall / Online stream</td></tr>` +
              `</table>` +
              `<div style="text-align:center;"><a href="https://example.com/confirm" target="_blank" style="display:inline-block; background-color:#CA3535; color:#ffffff; font-size:14px; font-weight:700; text-decoration:none; padding:12px 28px; border-radius:8px;">Confirm Attendance →</a></div>` +
            `</td></tr>` +
          `</table>` +
        `</div>`,
    },

    reminder: {
      label: 'Event Countdown Reminder',
      desc: 'High-impact reminder card with quick checklist',
      subject: "Happening Soon: Don't Miss Out",
      html: shell(
        `<div style="text-align:center;">` +
          `<span style="display:inline-block; background-color:#FFB800; color:#171717; font-size:11px; font-weight:800; letter-spacing:2px; padding:5px 14px; border-radius:6px;">FINAL REMINDER</span>` +
          `<h1 style="margin:14px 0 10px 0; font-size:26px; line-height:1.25; font-weight:800; color:#171717;">See you tomorrow, {{name}}!</h1>` +
          `<p style="margin:0 0 18px 0; font-size:15px; line-height:1.6; color:#525252;">We are excited to have you with us. Here are a few quick reminders before the event starts:</p>` +
        `</div>` +
        `<div style="background-color:#ffffff; border:1px solid #FFE08A; border-radius:10px; padding:14px 20px;">` +
          `<ul style="margin:0; padding-left:18px; font-size:14px; line-height:1.85; color:#404040;">` +
            `<li>Arrive 15 minutes early for registration and networking.</li>` +
            `<li>Bring your confirmation email or ID.</li>` +
            `<li>Check our website for live venue updates.</li>` +
          `</ul>` +
        `</div>`,
        { cardBg: '#FFF8E6', border: '#FFD966', top: '#FFB800' }
      ),
    },

    partnership: {
      label: 'Partnership Pitch',
      desc: 'Executive outreach email for companies and partners',
      subject: 'Partnership Invitation',
      html: shell(
        `<div style="font-family:Arial,Helvetica,sans-serif; font-size:11px; letter-spacing:2px; color:#CA3535; font-weight:700;">EXTERNAL RELATIONS &amp; PARTNERSHIPS</div>` +
        `<h1 style="margin:8px 0 18px 0; font-family:${SERIF}; font-size:25px; font-weight:700; color:#171717;">Dear {{name}},</h1>` +
        `<p style="margin:0 0 14px 0; font-family:${SERIF}; font-size:15px; line-height:1.75; color:#404040;">Warm greetings! We are reaching out to explore a possible collaboration with your organization. Our team connects curious people with practical opportunities to learn, grow, and make an impact.</p>` +
        `<p style="margin:0 0 20px 0; font-family:${SERIF}; font-size:15px; line-height:1.75; color:#404040;">We would be honored to partner with you for our upcoming flagship event and share a short primer on how we can work together.</p>` +
        `<div style="text-align:center; margin-top:22px;"><a href="https://example.com/primer" target="_blank" style="display:inline-block; font-family:Arial,Helvetica,sans-serif; background-color:#CA3535; color:#ffffff; font-size:13px; font-weight:700; text-decoration:none; padding:12px 26px; border-radius:6px;">View Partnership Primer →</a></div>`,
        { cardBg: '#ffffff', border: '#d4d4d4', top: '#171717', font: SERIF }
      ),
    },

    followup: {
      label: 'Certificate & Post-Event Recap',
      desc: 'Follow-up email with feedback form & download link',
      subject: 'Your Certificate & Event Recap',
      html: shell(
        `<div style="text-align:center;">` +
          `<h1 style="margin:0 0 10px 0; font-size:26px; line-height:1.25; font-weight:800; color:#171717;">Thank you, {{name}}!</h1>` +
          `<p style="margin:0 0 18px 0; font-size:15px; line-height:1.65; color:#404040;">Thank you for joining our recent session. You can now download your certificate and share your feedback using the buttons below.</p>` +
          `<div style="margin:0 0 4px 0;">` +
            `<a href="https://example.com/certificate" target="_blank" style="display:inline-block; background-color:#16A34A; color:#ffffff; font-size:13.5px; font-weight:700; text-decoration:none; padding:12px 22px; border-radius:8px; margin:4px;">Download Certificate</a>` +
            `<a href="https://example.com/feedback" target="_blank" style="display:inline-block; background-color:#171717; color:#ffffff; font-size:13.5px; font-weight:700; text-decoration:none; padding:12px 22px; border-radius:8px; margin:4px;">Share Feedback</a>` +
          `</div>` +
        `</div>`,
        { cardBg: '#F3FBF5', border: '#BBF0C8', top: '#16A34A' }
      ),
    },

    productUpdate: {
      label: 'Product Update',
      desc: 'Feature list, preview image and release notes button',
      subject: 'A new feature is ready to try',
      html: shell(
        `<div style="font-size:11px; letter-spacing:2px; font-weight:700; color:#CA3535;">PRODUCT UPDATE</div>` +
        `<h1 style="margin:8px 0 10px 0; font-size:26px; line-height:1.25; font-weight:800; color:#171717;">Hi {{name}}, here is what changed</h1>` +
        `<p style="margin:0 0 16px 0; font-size:15px; line-height:1.65; color:#404040;">This release adds three changes that shorten the time between an idea and a finished draft. Replace the list below with the details your readers need.</p>` +
        `<div style="margin:0 0 16px 0; text-align:center;"><img src="${A.cardB}" alt="Product update preview" width="500" style="width:100%; max-width:500px; border-radius:10px; display:block; margin:0 auto;"${ONERR}></div>` +
        `<ul style="margin:0 0 20px 0; padding-left:20px; font-size:14px; line-height:1.85; color:#404040;">` +
          `<li><strong>Faster search:</strong> results now load while you type.</li>` +
          `<li><strong>Shared drafts:</strong> invite a reviewer with one link.</li>` +
          `<li><strong>Cleaner exports:</strong> fonts and spacing stay intact.</li>` +
        `</ul>` +
        `<div style="text-align:center;"><a href="https://example.com/release-notes" target="_blank" style="display:inline-block; background-color:#CA3535; color:#ffffff; font-size:14px; font-weight:700; text-decoration:none; padding:12px 28px; border-radius:8px;">See the Release Notes →</a></div>`,
        { cardBg: '#f4f7fb', border: '#d7e0ec', top: '#2563EB' }
      ),
    },

    webinar: {
      label: 'Webinar Invite',
      desc: 'Session details, three takeaways and registration button',
      subject: 'Live session: Plan your next project',
      html:
        `<div style="margin:0; padding:20px 10px; background-color:#ffffff; font-family:${SANS}; color:#171717;">` +
          `<table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" style="max-width:600px; margin:0 auto; background-color:#f6f6f7; border:1px solid #e5e5e5; border-radius:16px; border-collapse:separate;">` +
            `<tr><td style="padding:0;"><img src="${A.bannerIntro}" alt="Webinar header" width="600" style="width:100%; max-width:598px; border-radius:15px 15px 0 0; display:block;"${ONERR}></td></tr>` +
            `<tr><td style="padding:24px 26px 4px 26px;">` +
              `<div style="font-size:11px; letter-spacing:2px; font-weight:700; color:#2563EB;">LIVE WEBINAR</div>` +
              `<h1 style="margin:8px 0 8px 0; font-size:26px; line-height:1.25; font-weight:800; color:#171717;">Plan your next project with us</h1>` +
              `<p style="margin:0 0 16px 0; font-size:15px; line-height:1.65; color:#404040;">Hi {{name}}, join a 45-minute session on Thursday, March 26 at 7:00 PM. Bring one question for the live Q&amp;A.</p>` +
            `</td></tr>` +
            `<tr><td style="padding:0 26px 4px 26px;">` +
              `<table role="presentation" width="100%" cellpadding="10" cellspacing="0" style="background-color:#ffffff; border:1px solid #e5e5e5; border-radius:10px; font-size:14px; color:#404040; border-collapse:separate;">` +
                `<tr><td style="border-bottom:1px solid #efefef;"><strong>Date:</strong> Thursday, March 26</td></tr>` +
                `<tr><td style="border-bottom:1px solid #efefef;"><strong>Time:</strong> 7:00 PM to 7:45 PM</td></tr>` +
                `<tr><td><strong>Format:</strong> Online room, link sent after registration</td></tr>` +
              `</table>` +
            `</td></tr>` +
            `<tr><td style="padding:18px 26px 24px 26px;">` +
              `<p style="margin:0 0 8px 0; font-size:14px; font-weight:700; color:#171717;">What you will leave with</p>` +
              `<p style="margin:0 0 18px 0; font-size:14px; line-height:1.75; color:#404040;">A one-page project brief template, a checklist for scope reviews, and a recording you can share with your team.</p>` +
              `<a href="https://example.com/webinar" target="_blank" style="display:inline-block; background-color:#2563EB; color:#ffffff; font-size:14px; font-weight:700; text-decoration:none; padding:12px 28px; border-radius:8px;">Save My Seat →</a>` +
            `</td></tr>` +
          `</table>` +
        `</div>`,
    },

    feedback: {
      label: 'Feedback Request',
      desc: 'Short survey ask with three rating rows and button',
      subject: 'Two minutes to share your feedback',
      html: shell(
        `<div style="text-align:center;">` +
          `<div style="display:inline-block; background-color:#171717; color:#ffffff; font-size:11px; font-weight:700; letter-spacing:2px; padding:5px 12px; border-radius:6px;">TWO-MINUTE SURVEY</div>` +
          `<h1 style="margin:14px 0 10px 0; font-size:27px; line-height:1.25; font-weight:800; color:#171717;">How did we do, {{name}}?</h1>` +
          `<p style="margin:0 0 18px 0; font-size:15px; line-height:1.65; color:#525252;">Your answers help us choose the next set of improvements. The survey has six questions and closes on March 28.</p>` +
        `</div>` +
        `<div style="background-color:#ffffff; border:1px solid #e5e5e5; border-radius:10px; padding:6px 18px;">` +
          `<p style="margin:12px 0; font-size:14px; color:#404040;"><strong>1.</strong> How useful was the session?</p>` +
          `<p style="margin:12px 0; border-top:1px solid #efefef; padding-top:12px; font-size:14px; color:#404040;"><strong>2.</strong> How clear were the materials?</p>` +
          `<p style="margin:12px 0; border-top:1px solid #efefef; padding-top:12px; font-size:14px; color:#404040;"><strong>3.</strong> What should we change next time?</p>` +
        `</div>` +
        `<div style="text-align:center; padding-top:20px;"><a href="https://example.com/survey" target="_blank" style="display:inline-block; background-color:#CA3535; color:#ffffff; font-size:14px; font-weight:700; text-decoration:none; padding:12px 28px; border-radius:8px;">Open the Survey →</a></div>`,
        { cardBg: '#f7f4ff', border: '#ded4f5', top: '#7C3AED' }
      ),
    },

    welcome: {
      label: 'Welcome & Next Steps',
      desc: 'Onboarding note with three setup steps and CTA',
      subject: 'Welcome aboard, {{name}}',
      html:
        `<div style="margin:0; padding:20px 10px; background-color:#ffffff; font-family:${SANS}; color:#171717;">` +
          `<table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" style="max-width:600px; margin:0 auto; background-color:#f6f6f7; border:1px solid #e5e5e5; border-radius:16px; border-collapse:separate;">` +
            `<tr><td style="padding:20px 20px 4px 20px;"><img src="${A.bannerWide}" alt="Welcome banner" width="560" style="width:100%; max-width:560px; border-radius:10px; display:block;"${ONERR}></td></tr>` +
            `<tr><td style="padding:20px 26px 4px 26px;">` +
              `<h1 style="margin:0 0 10px 0; font-size:26px; line-height:1.25; font-weight:800; color:#171717;">Welcome, {{name}}!</h1>` +
              `<p style="margin:0 0 18px 0; font-size:15px; line-height:1.65; color:#404040;">Your account is ready. Three short steps below get you to your first project. Each one takes less than five minutes.</p>` +
            `</td></tr>` +
            `<tr><td style="padding:0 26px 4px 26px;">` +
              `<div style="background-color:#ffffff; border:1px solid #e5e5e5; border-radius:10px; padding:14px 16px; margin-bottom:10px;"><strong style="color:#16A34A;">01.</strong> <strong>Set your profile.</strong> Add your name, role, and time zone.</div>` +
              `<div style="background-color:#ffffff; border:1px solid #e5e5e5; border-radius:10px; padding:14px 16px; margin-bottom:10px;"><strong style="color:#16A34A;">02.</strong> <strong>Invite your team.</strong> Send one link to the people who will review your work.</div>` +
              `<div style="background-color:#ffffff; border:1px solid #e5e5e5; border-radius:10px; padding:14px 16px; margin-bottom:18px;"><strong style="color:#16A34A;">03.</strong> <strong>Create a draft.</strong> Pick a template and publish it when you are ready.</div>` +
            `</td></tr>` +
            `<tr><td style="padding:0 26px 26px 26px;"><a href="https://example.com/start" target="_blank" style="display:inline-block; background-color:#16A34A; color:#ffffff; font-size:14px; font-weight:700; text-decoration:none; padding:12px 28px; border-radius:8px;">Open Your Account →</a></td></tr>` +
          `</table>` +
        `</div>`,
    },

    invoice: {
      label: 'Invoice Reminder',
      desc: 'Amount due box, payment date and billing button',
      subject: 'Invoice 1042 is ready',
      html: shell(
        `<div style="font-size:11px; letter-spacing:2px; font-weight:700; color:#CA3535;">BILLING NOTICE</div>` +
        `<h1 style="margin:8px 0 10px 0; font-size:26px; line-height:1.25; font-weight:800; color:#171717;">Invoice 1042 for {{name}}</h1>` +
        `<p style="margin:0 0 16px 0; font-size:15px; line-height:1.65; color:#404040;">The invoice for your February services is attached to this email. Payment is due on March 28, 2026.</p>` +
        `<table role="presentation" width="100%" cellpadding="11" cellspacing="0" style="background-color:#ffffff; border:1px solid #e5e5e5; border-radius:10px; margin-bottom:18px; font-size:14px; color:#404040; border-collapse:separate;">` +
          `<tr><td style="border-bottom:1px solid #efefef;">Invoice number</td><td align="right" style="border-bottom:1px solid #efefef; font-weight:700; color:#171717;">INV-1042</td></tr>` +
          `<tr><td style="border-bottom:1px solid #efefef;">Issued</td><td align="right" style="border-bottom:1px solid #efefef;">March 14, 2026</td></tr>` +
          `<tr><td style="border-bottom:1px solid #efefef;">Due</td><td align="right" style="border-bottom:1px solid #efefef;">March 28, 2026</td></tr>` +
          `<tr><td><strong>Amount due</strong></td><td align="right" style="font-size:18px; font-weight:800; color:#CA3535;">$240.00</td></tr>` +
        `</table>` +
        `<p style="margin:0 0 18px 0; font-size:13px; line-height:1.6; color:#6b7280;">If you already sent payment, reply to this message and we will match it to your account.</p>` +
        `<div style="text-align:center;"><a href="https://example.com/invoice/1042" target="_blank" style="display:inline-block; background-color:#171717; color:#ffffff; font-size:14px; font-weight:700; text-decoration:none; padding:12px 28px; border-radius:8px;">View Invoice and Pay →</a></div>`,
        { cardBg: '#fff8f8', border: '#f5d0d0', top: '#CA3535' }
      ),
    },

    press: {
      label: 'Press Release',
      desc: 'Media header, release body, quote and press contact',
      subject: 'For Immediate Release: Registration opens today',
      html: shell(
        `<div style="font-size:11px; letter-spacing:2px; font-weight:700; color:#CA3535;">FOR IMMEDIATE RELEASE</div>` +
        `<h1 style="margin:8px 0 8px 0; font-family:${SERIF}; font-size:27px; line-height:1.25; font-weight:700; color:#171717;">Registration opens for the 2026 community workshop series</h1>` +
        `<p style="margin:0 0 14px 0; font-size:12px; color:#6b7280;">NORTHSTAR, March 14, 2026 / Hello {{name}}, the release below is ready to share.</p>` +
        `<p style="margin:0 0 14px 0; font-family:${SERIF}; font-size:15px; line-height:1.75; color:#404040;">Northstar Office will host twelve free workshops from April to June. Sessions cover budgeting, public speaking, and basic web publishing. Each workshop is limited to twenty attendees.</p>` +
        `<p style="margin:0 0 16px 0; font-family:${SERIF}; font-size:15px; line-height:1.75; color:#404040;">Registration opens today at 9:00 AM on the Northstar website. A full schedule and accessibility notes are posted there.</p>` +
        `<div style="border-left:4px solid #CA3535; padding:4px 0 4px 16px; margin:0 0 18px 0;"><p style="margin:0; font-family:${SERIF}; font-size:16px; line-height:1.65; color:#262626;">"We kept the sessions small so every attendee can ask questions and leave with something useful," said Dana Cruz, program lead.</p></div>` +
        `<p style="margin:0 0 20px 0; font-size:13px; line-height:1.6; color:#525252;"><strong>Media contact:</strong> press@example.com / 555-0142</p>` +
        `<div style="text-align:center;"><a href="https://example.com/press-kit" target="_blank" style="display:inline-block; background-color:#CA3535; color:#ffffff; font-size:14px; font-weight:700; text-decoration:none; padding:12px 28px; border-radius:8px;">Download Press Kit →</a></div>`,
        { cardBg: '#ffffff', border: '#d4d4d4', top: '#171717', font: SERIF }
      ),
    },

    donation: {
      label: 'Fundraiser Appeal',
      desc: 'Campaign goal, three giving tiers and donate button',
      subject: 'Help us reach the campaign goal',
      html: shell(
        `<div style="font-size:11px; letter-spacing:2px; font-weight:700; color:#B45309;">COMMUNITY FUNDRAISER</div>` +
        `<h1 style="margin:8px 0 10px 0; font-size:26px; line-height:1.25; font-weight:800; color:#171717;">{{name}}, your gift goes directly to the work</h1>` +
        `<p style="margin:0 0 16px 0; font-size:15px; line-height:1.65; color:#404040;">We are raising $12,000 for the spring repair fund. So far, 164 neighbors have given $7,420. Every gift stays in the neighborhood.</p>` +
        `<div style="background-color:#ffffff; border:1px solid #f0d9b5; border-radius:10px; padding:16px; margin:0 0 16px 0;">` +
          `<div style="font-size:12px; font-weight:700; letter-spacing:1px; color:#B45309;">CAMPAIGN PROGRESS</div>` +
          `<div style="font-size:22px; font-weight:800; color:#171717; margin:4px 0 2px 0;">$7,420 raised of $12,000</div>` +
          `<div style="font-size:13px; color:#6b7280;">Goal deadline: April 30, 2026</div>` +
        `</div>` +
        `<table role="presentation" width="100%" cellpadding="10" cellspacing="0" style="background-color:#ffffff; border:1px solid #e5e5e5; border-radius:10px; margin-bottom:18px; font-size:14px; color:#404040; border-collapse:separate;">` +
          `<tr><td width="76" style="border-bottom:1px solid #efefef; font-weight:800; color:#B45309;">$25</td><td style="border-bottom:1px solid #efefef;">Supplies for one repair kit</td></tr>` +
          `<tr><td style="border-bottom:1px solid #efefef; font-weight:800; color:#B45309;">$75</td><td style="border-bottom:1px solid #efefef;">Tools for one Saturday work crew</td></tr>` +
          `<tr><td style="font-weight:800; color:#B45309;">$150</td><td>Materials for one shared garden bed</td></tr>` +
        `</table>` +
        `<div style="text-align:center;"><a href="https://example.com/donate" target="_blank" style="display:inline-block; background-color:#B45309; color:#ffffff; font-size:14px; font-weight:700; text-decoration:none; padding:12px 28px; border-radius:8px;">Give to the Campaign →</a></div>`,
        { cardBg: '#fff9ef', border: '#f0d9b5', top: '#B45309' }
      ),
    },

    serviceNotice: {
      label: 'Service Notice',
      desc: 'Maintenance window, affected services and status link',
      subject: 'Scheduled maintenance on March 21',
      html: shell(
        `<div style="display:inline-block; background-color:#171717; color:#ffffff; font-size:11px; font-weight:700; letter-spacing:2px; padding:5px 12px; border-radius:6px;">SERVICE NOTICE</div>` +
        `<h1 style="margin:14px 0 10px 0; font-size:26px; line-height:1.25; font-weight:800; color:#171717;">Planned maintenance window</h1>` +
        `<p style="margin:0 0 16px 0; font-size:15px; line-height:1.65; color:#404040;">Hi {{name}}, we will update the database on Saturday, March 21 from 11:00 PM to 1:00 AM. Sign-in and outgoing email will be unavailable during this window.</p>` +
        `<table role="presentation" width="100%" cellpadding="11" cellspacing="0" style="background-color:#ffffff; border:1px solid #e5e5e5; border-radius:10px; margin-bottom:16px; font-size:14px; color:#404040; border-collapse:separate;">` +
          `<tr><td style="border-bottom:1px solid #efefef;"><strong>Starts:</strong> March 21, 11:00 PM</td></tr>` +
          `<tr><td style="border-bottom:1px solid #efefef;"><strong>Ends:</strong> March 22, 1:00 AM</td></tr>` +
          `<tr><td><strong>Affected:</strong> Dashboard, sign-in, and send queue</td></tr>` +
        `</table>` +
        `<p style="margin:0 0 18px 0; font-size:14px; line-height:1.65; color:#525252;">Scheduled emails due during the window will wait and send when the service returns. No action is needed from you.</p>` +
        `<div style="text-align:center;"><a href="https://example.com/status" target="_blank" style="display:inline-block; background-color:#2563EB; color:#ffffff; font-size:14px; font-weight:700; text-decoration:none; padding:12px 28px; border-radius:8px;">Check System Status →</a></div>`,
        { cardBg: '#f2f7ff', border: '#cdddf5', top: '#2563EB' }
      ),
    },
  };

  /* Extra detail section appended inside every business template card */
  function boostBlock(def) {
    const rows = Array.isArray(def.details) ? def.details : [];
    const points = Array.isArray(def.points) ? def.points : [];
    const detailHtml = rows.length
      ? `<table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" style="background-color:#ffffff; border:1px solid #e5e5e5; border-radius:8px; border-collapse:separate; margin:0 0 12px 0; font-size:13px; color:#404040;">` +
        rows.map(([label, value], index) => `<tr><td width="34%" valign="top" style="padding:8px 10px; border-bottom:${index === rows.length - 1 ? '0' : '1px solid #efefef'}; font-size:11px; font-weight:700; letter-spacing:0.4px; color:#6b7280;">${label}</td><td valign="top" style="padding:8px 10px; border-bottom:${index === rows.length - 1 ? '0' : '1px solid #efefef'}; font-size:13px; line-height:1.5; font-weight:600; color:#171717;">${value}</td></tr>`).join('') +
        `</table>`
      : '';
    const pointsHtml = points.length
      ? `<ul style="margin:0 0 12px 0; padding-left:18px; font-size:13.5px; line-height:1.7; color:#404040;">${points.map((point) => `<li style="margin:0 0 4px 0;">${point}</li>`).join('')}</ul>`
      : '';
    const noteHtml = def.note
      ? `<div style="background-color:#ffffff; border:1px solid #e5e5e5; border-left:4px solid #CA3535; border-radius:7px; padding:10px 12px; margin:0 0 10px 0; font-size:13px; line-height:1.6; color:#404040;"><strong style="color:#171717;">${def.noteTitle || 'Good to know'}:</strong> ${def.note}</div>`
      : '';
    return (
      `<div style="margin:22px 0 0 0; padding-top:16px; border-top:1px solid #e5e5e5; font-family:${SANS};">` +
        `<div style="font-size:10px; letter-spacing:1.8px; font-weight:700; color:#CA3535;">${def.kicker || 'MORE DETAILS'}</div>` +
        `<h2 style="margin:6px 0 10px 0; font-size:16px; line-height:1.3; font-weight:800; color:#171717;">${def.title}</h2>` +
        detailHtml + pointsHtml + noteHtml +
        `<p style="margin:10px 0 0 0; font-size:12px; line-height:1.6; color:#6b7280;">${def.contact || 'Questions? Reply to this email and the team will help.'}<br /><a href="{{unsubscribe_url}}" style="color:#6b7280; text-decoration:underline;">Unsubscribe</a></p>` +
      `</div>`
    );
  }

  function insertIntoCard(html, block, options = {}) {
    if (options.before && html.includes(options.before)) return html.replace(options.before, block + options.before);
    if (options.newsletterMarker && html.includes(options.newsletterMarker)) {
      return html.replace(options.newsletterMarker, `<tr><td style="padding:0 24px 20px 24px;">${block}</td></tr>` + options.newsletterMarker);
    }
    const idx = html.lastIndexOf('</td></tr></table>');
    if (idx >= 0) return html.slice(0, idx) + block + html.slice(idx);
    return html + block;
  }

  const TEMPLATE_BOOSTS = {
    launch: {
      title: 'Event details and what to bring',
      details: [['Date', 'Friday, May 15'], ['Time', '6:00 PM to 9:00 PM'], ['Venue', 'Northstar Hall'], ['RSVP by', 'Friday, May 8']],
      points: ['Doors and badge pickup open at 5:30 PM in the east lobby.', 'Bring a photo ID for the guest list; no printed ticket is needed.', 'Dinner includes vegetarian and gluten-free options; add dietary notes when you RSVP.'],
      noteTitle: 'Parking and access', note: 'The east lot has 40 free spaces and step-free entry from Harbor Road. Reply if you need a quiet seat or an accommodation.',
      contact: 'Questions about the evening? Write events@example.com or reply to this email.',
    },
    newsletter: {
      title: 'Dates and quick links',
      details: [['Next issue', 'Friday, April 3'], ['Story deadline', 'Tuesday, March 31'], ['Community call', 'Thursday, April 9'], ['Send tips', 'news@example.com']],
      points: ['Send a short story, photo or event date by Tuesday noon for the next issue.', 'Community updates under 80 words get priority in the Key updates section.', 'Reply to this email if a link is broken or a date needs correcting.'],
      noteTitle: 'Reading this in a group', note: 'Forward the web version or share the sign-up link with anyone who wants the monthly digest.',
      contact: 'Newsletter team: news@example.com.',
    },
    blank: {
      title: 'A simple checklist before you send',
      details: [['Audience', 'Who needs this message?'], ['Action', 'What should they do next?'], ['Deadline', 'When do they need to act?']],
      points: ['Keep the first two sentences focused on the reason for the email.', 'Add one clear button or link for the next step.', 'Check the preview on Phone before sending to a large list.'],
      noteTitle: 'Need a hand', note: 'Pick a Layout or Template to start with a structured design, or use the Blocks tab for callouts and dividers.',
      contact: 'Reply to this email if you have a question about your draft.',
    },
    announcement: {
      title: 'Action checklist and contacts',
      details: [['Effective date', 'Monday, March 23'], ['Owner', 'Program team'], ['Questions due', 'Wednesday, March 25'], ['Contact', 'updates@example.com']],
      points: ['Read the linked details before the effective date.', 'Send any correction to the program team by Wednesday noon.', 'Share this notice with one person on your team who needs to act on it.'],
      noteTitle: 'Accessible version', note: 'A plain-text and large-print copy is available by reply. Tell us the format you need and we will send it within one business day.',
      contact: 'Program desk: updates@example.com.',
    },
    thankyou: {
      title: 'What your support made possible',
      details: [['Volunteer hours', '126 this season'], ['Sessions held', '14 workshops'], ['People reached', '310 neighbors']],
      points: ['Neighbors learned practical skills they can use right away.', 'Three new volunteer hosts completed training and are leading sessions.', 'Spring materials are already funded for the next six workshops.'],
      noteTitle: 'Stay connected', note: 'The spring calendar is posted on the events page. Reply if you would like to help with one session or share a skill.',
      contact: 'Volunteer team: volunteers@example.com.',
    },
    recruitment: {
      title: 'Role details and process',
      details: [['Commitment', '4 to 6 hours per week'], ['Location', 'Harbor office or hybrid'], ['Applications close', 'Friday, April 3'], ['Start date', 'Monday, April 20']],
      points: ['Step 1: Send your resume and a short note about why this role fits.', 'Step 2: A 30-minute call with the program lead.', 'Step 3: A short practical task with a team member and a reference check.'],
      noteTitle: 'What we look for', note: 'You do not need a specific degree. We look for clear writing, reliable follow-through and interest in community work.',
      contact: 'Hiring team: hiring@example.com.',
    },
    eventInvite: {
      title: 'Before you arrive',
      details: [['Parking', 'East lot, free for guests'], ['Access', 'Step-free from Harbor Road'], ['Food', 'Vegetarian and gluten-free'], ['RSVP by', 'Friday, March 13']],
      points: ['Bring a photo ID or this email for check-in at the door.', 'The hall is a six-minute walk from Harbor Station and has a covered drop-off.', 'Add dietary needs or a quiet-seat request when you RSVP.'],
      noteTitle: 'Changes', note: 'If a session or room changes, an update is sent by 6:00 PM the evening before the event.',
      contact: 'Event desk: events@example.com.',
    },
    reminder: {
      title: 'Final checklist for the day',
      details: [['Date', 'Saturday, March 14'], ['Doors', '5:30 PM'], ['Venue', 'Northstar Hall'], ['Check-in', 'East lobby by 6:00 PM']],
      points: ['Bring this email or a photo ID for fast check-in.', 'Save the venue map or plan to arrive 15 minutes early for registration.', 'Reply if you need a quiet seat or a step-free route through the hall.'],
      noteTitle: 'If plans changed', note: 'Let the host team know as soon as you can so the seat can go to someone on the waitlist. There is no fee to cancel.',
      contact: 'Host team: events@example.com.',
    },
    partnership: {
      title: 'What we bring to a partnership',
      details: [['Proposal stage', 'Initial conversation'], ['Decision window', 'Three to four weeks'], ['Next call', 'Week of March 23'], ['Contact', 'partners@example.com']],
      points: ['A named program lead and a clear two-page brief for your team.', 'Shared planning notes and a single approval calendar.', 'A post-event recap with audience numbers, quotes and photos for your report.'],
      noteTitle: 'How the first call works', note: 'We spend 30 minutes on your goals, the audience you want to reach and the timing that fits your planning cycle.',
      contact: 'Partnerships desk: partners@example.com.',
    },
    followup: {
      title: 'Your next steps and dates',
      details: [['Certificate', 'Download opens now'], ['Feedback form', 'Closes Monday, March 23'], ['Next session', 'Thursday, April 16'], ['Contact', 'program@example.com']],
      points: ['Download the certificate and save a copy for your records.', 'The feedback form has six questions and takes about two minutes.', 'The next session is free for current participants; register from the link below.'],
      noteTitle: 'Certificate name', note: 'Certificates use the name you added at registration. Reply with the exact spelling if a correction is needed and we will issue a new file.',
      contact: 'Program desk: program@example.com.',
    },
    productUpdate: {
      title: 'Release details and help',
      details: [['Status', 'Available now'], ['Plans', 'All paid workspaces'], ['Rollout', 'Complete by Thursday'], ['Help', 'Release notes in the app']],
      points: ['Saved views and bulk exports are available from the main menu.', 'Admins can limit exports to one owner role in workspace settings.', 'If a saved view looks empty, clear the active filter and save it again.'],
      noteTitle: 'Migration note', note: 'Old export links keep working for 30 days. Replace shared links before the window closes.',
      contact: 'Product support: support@example.com.',
    },
    webinar: {
      title: 'Session details and recording',
      details: [['Date', 'Thursday, March 26'], ['Time', '7:00 PM to 7:45 PM'], ['Platform', 'Online room, link after RSVP'], ['Recording', 'Sent to registrants for 30 days']],
      points: ['The session is for anyone planning a project with a small team.', 'Bring one question for the live Q&A at the end.', 'A one-page brief template and checklist are shared after the session.'],
      noteTitle: 'Joining the room', note: 'The join link arrives 24 hours and one hour before the start. Replay and slides go out the next morning even if you cannot attend live.',
      contact: 'Webinar desk: events@example.com.',
    },
    feedback: {
      title: 'Survey details and privacy',
      details: [['Length', '6 questions / 2 minutes'], ['Closes', 'Saturday, March 28'], ['Privacy', 'Answers reported only as a group'], ['Results', 'Shared in the April digest']],
      points: ['Ratings use a five-point scale, with one optional comment box.', 'Do not include names or private details in the comment box.', 'The survey closes at 5:00 PM on March 28 and will not reopen.'],
      noteTitle: 'Why it matters', note: 'Past answers led to shorter sessions, printed handouts and a quieter room for participants who need one.',
      contact: 'Program desk: feedback@example.com.',
    },
    welcome: {
      title: 'Your first week at a glance',
      details: [['Day 1', 'Monday, April 6 at 9:00 AM'], ['First task', 'One short project with a buddy'], ['Buddy', 'Maya Flores, program host'], ['Help desk', 'it@example.com / front desk']],
      points: ['Bring a photo ID on day one for your badge and building access.', 'Your work email and calendar are ready before 8:30 AM.', 'Add a 15-minute check-in with your manager on Wednesday and Friday.'],
      noteTitle: 'Questions are expected', note: 'No one knows the tools on day one. The team keeps a shared questions document and reviews it each Friday.',
      contact: 'People desk: people@example.com.',
    },
    invoice: {
      title: 'Payment details and help',
      details: [['Invoice', 'INV-1042'], ['Amount due', '$240.00'], ['Due date', 'March 28, 2026'], ['Methods', 'Bank transfer or card']],
      points: ['Include the invoice number in the transfer reference so the payment matches your account.', 'Card payments post within two business days on the billing page.', 'Need a purchase order shown on the invoice? Reply before March 24.'],
      noteTitle: 'Late payments', note: 'Payment after the due date may pause the account on April 4. Reply if you need a short extension or a revised invoice.',
      contact: 'Billing desk: billing@example.com.',
    },
    press: {
      title: 'About Northstar Office and media contacts',
      details: [['Media contact', 'press@example.com / 555-0142'], ['Interview window', 'March 14 to 31'], ['Assets', 'Logo, headshots and fact sheet'], ['Release date', 'For immediate release']],
      points: ['Northstar Office runs free workshops and community programs in Harbor.', 'The 2026 series includes twelve sessions from April to June with 240 seats.', 'Photos and b-roll are available in the press kit for editorial use.'],
      noteTitle: 'Media inquiries', note: 'Dana Cruz is available for interviews on weekday afternoons through March. Send the outlet, topic and requested format to press@example.com.',
      contact: 'Press office: press@example.com.',
    },
    donation: {
      title: 'Where the funds go and how they are tracked',
      details: [['Goal', '$12,000'], ['Raised so far', '$7,420 from 164 donors'], ['Deadline', 'April 30, 2026'], ['Receipts', 'Posted every Friday']],
      points: ['$25 covers supplies for one repair kit.', '$75 supplies tools for one Saturday work crew.', '$150 covers materials for one shared garden bed.'],
      noteTitle: 'Accountability', note: 'Every purchase is matched to a receipt and posted on the campaign page each Friday. Unused funds roll to the next repair cycle.',
      contact: 'Campaign desk: donate@example.com.',
    },
    serviceNotice: {
      title: 'What works during the maintenance window',
      details: [['Starts', 'Saturday, March 21, 11:00 PM'], ['Ends', 'Sunday, March 22, 1:00 AM'], ['Status page', 'status.example.com'], ['Help desk', 'ops@example.com']],
      points: ['Scheduled emails due during the window wait and send when service returns.', 'Drafts already saved in this browser stay available during the window.', 'The status page updates every 15 minutes while work is under way.'],
      noteTitle: 'No action needed', note: 'If work finishes early, service resumes and a note goes out. No data is deleted during the update.',
      contact: 'Operations desk: ops@example.com.',
    },
  };

  Object.entries(TEMPLATE_BOOSTS).forEach(([key, def]) => {
    const tpl = GM.SAMPLE_TEMPLATES[key];
    if (!tpl) return;
    const block = boostBlock(def);
    tpl.html = insertIntoCard(tpl.html, block, {
      newsletterMarker: `<tr><td align="center" style="padding:14px 20px 20px 20px;"><img src="${A.footerStrip}"`,
    });
  });

  /* Structural layout presets - swap the skeleton, keep everything editable */
  GM.LAYOUT_PRESETS = {
    hero: {
      label: 'Hero Banner',
      desc: 'Big banner, centered headline, intro and CTA',
      subject: 'A quick announcement',
      html:
        `<div style="margin:0; padding:20px 10px; background-color:#ffffff; font-family:${SANS}; color:#171717;">` +
          `<table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" style="max-width:600px; margin:0 auto; background-color:#f6f6f7; border:1px solid #e5e5e5; border-radius:16px; border-collapse:separate;">` +
            `<tr><td style="padding:0;"><img src="${A.bannerWide}" alt="Hero banner" width="600" style="width:100%; max-width:598px; border-radius:15px 15px 0 0; display:block;"${ONERR}></td></tr>` +
            `<tr><td align="center" style="padding:28px 28px 8px 28px;"><h1 style="margin:0 0 12px 0; font-size:29px; line-height:1.2; font-weight:800; color:#171717;">Hello, {{name}}!</h1><p style="margin:0; font-size:15px; line-height:1.7; color:#525252; max-width:470px;">Add your main message here. The hero layout puts the banner and headline first. Use it for invitations and announcements.</p></td></tr>` +
            `<tr><td align="center" style="padding:18px 28px 32px 28px;"><a href="https://example.com" target="_blank" style="display:inline-block; background-color:#CA3535; color:#ffffff; font-size:14px; font-weight:700; text-decoration:none; padding:12px 28px; border-radius:8px;">Learn More →</a></td></tr>` +
          `</table>` +
        `</div>`,
    },

    twoCol: {
      label: 'Two-Column Updates',
      desc: 'Greeting + two side-by-side story cards',
      subject: 'Latest updates for you',
      html: shell(
        `<h1 style="margin:0 0 6px 0; font-size:25px; line-height:1.25; font-weight:800; color:#171717;">Hello, {{name}}!</h1>` +
        `<p style="margin:0 0 18px 0; font-size:15px; line-height:1.6; color:#525252;">Here are the latest updates from our team.</p>` +
        `<table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%"><tr>` +
          `<td valign="top" width="50%" style="padding-right:8px;"><table role="presentation" width="100%" style="background-color:#ffffff; border:1px solid #e5e5e5; border-radius:12px; border-collapse:separate;"><tr><td style="padding:16px;"><h3 style="margin:0 0 8px 0; font-size:16px; color:#171717;">Update One</h3><p style="margin:0 0 12px 0; font-size:13px; line-height:1.6; color:#6b7280;">Describe the first update or opportunity here.</p><a href="https://example.com" target="_blank" style="font-size:13px; font-weight:700; color:#CA3535; text-decoration:none;">Read more →</a></td></tr></table></td>` +
          `<td valign="top" width="50%" style="padding-left:8px;"><table role="presentation" width="100%" style="background-color:#ffffff; border:1px solid #e5e5e5; border-radius:12px; border-collapse:separate;"><tr><td style="padding:16px;"><h3 style="margin:0 0 8px 0; font-size:16px; color:#171717;">Update Two</h3><p style="margin:0 0 12px 0; font-size:13px; line-height:1.6; color:#6b7280;">Describe the second update or reminder here.</p><a href="https://example.com" target="_blank" style="font-size:13px; font-weight:700; color:#CA3535; text-decoration:none;">Read more →</a></td></tr></table></td>` +
        `</tr></table>`
      ),
    },

    sidebar: {
      label: 'Story + Sidebar',
      desc: 'Long-form story beside a quick-links sidebar',
      subject: 'A message for you',
      html: shell(
        `<h1 style="margin:0 0 16px 0; font-size:25px; line-height:1.25; font-weight:800; color:#171717;">Hello, {{name}}!</h1>` +
        `<table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%"><tr>` +
          `<td valign="top" width="62%" style="padding-right:14px;"><h2 style="margin:0 0 10px 0; font-size:18px; color:#171717;">Main story headline</h2><p style="margin:0 0 12px 0; font-size:14px; line-height:1.7; color:#404040;">Write the main story or announcement here. This layout keeps long copy readable while giving quick links their own space.</p><p style="margin:0; font-size:14px; line-height:1.7; color:#404040;">Add another paragraph of details, then replace this placeholder text.</p></td>` +
          `<td valign="top" width="38%" style="background-color:#171717; border-radius:12px; padding:16px;"><h3 style="margin:0 0 10px 0; font-size:13px; letter-spacing:1px; color:#ffffff;">QUICK LINKS</h3><p style="margin:0 0 10px 0; font-size:13px; line-height:1.5;"><a href="https://example.com" target="_blank" style="color:#FACECB; text-decoration:none;">→ Register here</a></p><p style="margin:0 0 10px 0; font-size:13px; line-height:1.5;"><a href="https://example.com" target="_blank" style="color:#FACECB; text-decoration:none;">→ Event details</a></p><p style="margin:0; font-size:13px; line-height:1.5;"><a href="https://example.com" target="_blank" style="color:#FACECB; text-decoration:none;">→ Contact the team</a></p></td>` +
        `</tr></table>`
      ),
    },

    minimal: {
      label: 'Minimal Note',
      desc: 'Clean, left-aligned personal note',
      subject: 'A quick note',
      html:
        `<div style="margin:0; padding:20px 10px; background-color:#ffffff; font-family:${SANS}; color:#171717;">` +
          `<table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" style="max-width:580px; margin:0 auto; border-collapse:separate;">` +
            `<tr><td style="padding:22px 16px;">` +
              `<p style="margin:0 0 16px 0; font-size:16px; color:#171717;">Hi {{name}},</p>` +
              `<p style="margin:0 0 14px 0; font-size:15px; line-height:1.75; color:#404040;">Write your personal note here. Use the minimal layout for thank-you messages, quick reminders, and one-on-one follow-ups.</p>` +
              `<p style="margin:0 0 14px 0; font-size:15px; line-height:1.75; color:#404040;">You can still add links, images, and buttons using the toolbar above.</p>` +
              `<p style="margin:0; font-size:15px; line-height:1.75; color:#404040;">Best regards,<br /><strong style="color:#171717;">Your Name</strong></p>` +
            `</td></tr>` +
          `</table>` +
        `</div>`,
    },

    digest: {
      label: 'Digest List',
      desc: 'Stacked updates with dividers and a footer CTA',
      subject: 'Your weekly digest',
      html: shell(
        `<div style="font-size:11px; letter-spacing:2px; font-weight:700; color:#CA3535;">WEEKLY DIGEST</div>` +
        `<h1 style="margin:8px 0 18px 0; font-size:25px; line-height:1.25; font-weight:800; color:#171717;">Updates for {{name}}</h1>` +
        `<div style="border-top:1px solid #e5e5e5; padding:14px 0;"><h3 style="margin:0 0 6px 0; font-size:16px; color:#171717;">01. First update</h3><p style="margin:0; font-size:14px; line-height:1.6; color:#6b7280;">Short summary of the first item goes here.</p></div>` +
        `<div style="border-top:1px solid #e5e5e5; padding:14px 0;"><h3 style="margin:0 0 6px 0; font-size:16px; color:#171717;">02. Second update</h3><p style="margin:0; font-size:14px; line-height:1.6; color:#6b7280;">Short summary of the second item goes here.</p></div>` +
        `<div style="border-top:1px solid #e5e5e5; padding:14px 0;"><h3 style="margin:0 0 6px 0; font-size:16px; color:#171717;">03. Third update</h3><p style="margin:0; font-size:14px; line-height:1.6; color:#6b7280;">Short summary of the third item goes here.</p></div>` +
        `<div style="text-align:center; padding-top:16px;"><a href="https://example.com" target="_blank" style="display:inline-block; background-color:#CA3535; color:#ffffff; font-size:14px; font-weight:700; text-decoration:none; padding:12px 26px; border-radius:8px;">Open the Full Digest →</a></div>`
      ),
    },

    featureSplit: {
      label: 'Feature Split',
      desc: 'Image beside copy with a short checklist and CTA',
      subject: 'A closer look at what is new',
      html:
        `<div style="margin:0; padding:20px 10px; background-color:#ffffff; font-family:${SANS}; color:#171717;">` +
          `<table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" style="max-width:600px; margin:0 auto; background-color:#f6f6f7; border:1px solid #e5e5e5; border-radius:16px; border-collapse:separate;">` +
            `<tr><td style="padding:24px 24px 8px 24px;">` +
              `<div style="font-size:11px; letter-spacing:2px; font-weight:700; color:#CA3535;">FEATURE OVERVIEW</div>` +
              `<h1 style="margin:8px 0 0 0; font-size:25px; line-height:1.25; font-weight:800; color:#171717;">Hi {{name}}, here is what is new</h1>` +
            `</td></tr>` +
            `<tr><td style="padding:14px 24px 6px 24px;">` +
              `<table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%"><tr>` +
                `<td valign="top" width="44%" style="padding-right:14px;"><img src="${A.cardA}" alt="Feature preview" width="236" style="width:100%; max-width:236px; border-radius:10px; display:block;"${ONERR}></td>` +
                `<td valign="top" width="56%" style="font-size:14px; line-height:1.65; color:#404040;">` +
                  `<p style="margin:0 0 10px 0;">Use this space for the main benefit and how it works.</p>` +
                  `<p style="margin:0 0 10px 0;"><strong>1.</strong> Add the first point.<br /><strong>2.</strong> Add the second point.<br /><strong>3.</strong> Add the next step.</p>` +
                `</td>` +
              `</tr></table>` +
            `</td></tr>` +
            `<tr><td style="padding:10px 24px 26px 24px;"><a href="https://example.com" target="_blank" style="display:inline-block; background-color:#CA3535; color:#ffffff; font-size:14px; font-weight:700; text-decoration:none; padding:12px 26px; border-radius:8px;">Read the Overview →</a></td></tr>` +
          `</table>` +
        `</div>`,
    },

    magazine: {
      label: 'Editorial Feature',
      desc: 'Masthead, wide banner and two-story spread',
      subject: 'The quarterly briefing',
      html:
        `<div style="margin:0; padding:20px 10px; background-color:#ffffff; font-family:${SANS}; color:#171717;">` +
          `<table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" style="max-width:600px; margin:0 auto; background-color:#ffffff; border:1px solid #d4d4d4; border-radius:10px; border-collapse:separate;">` +
            `<tr><td style="padding:20px 24px 10px 24px; border-bottom:2px solid #171717;">` +
              `<table role="presentation" width="100%"><tr><td style="font-family:${SERIF}; font-size:20px; font-weight:700; color:#171717;">The Briefing</td><td align="right" style="font-size:10px; letter-spacing:1.8px; color:#6b7280;">ISSUE 04 / MARCH</td></tr></table>` +
            `</td></tr>` +
            `<tr><td style="padding:18px 24px 0 24px;"><img src="${A.bannerWide}" alt="Briefing cover image" width="552" style="width:100%; max-width:552px; border-radius:8px; display:block;"${ONERR}></td></tr>` +
            `<tr><td style="padding:18px 24px 6px 24px;">` +
              `<h1 style="margin:0 0 8px 0; font-family:${SERIF}; font-size:28px; line-height:1.2; font-weight:700; color:#171717;">A note for {{name}}</h1>` +
              `<p style="margin:0; font-size:14px; line-height:1.65; color:#525252;">Open this issue with the main update in two sentences. Keep the rest of the copy scannable.</p>` +
            `</td></tr>` +
            `<tr><td style="padding:14px 24px 24px 24px;">` +
              `<table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%"><tr>` +
                `<td valign="top" width="50%" style="padding-right:12px; border-right:1px solid #e5e5e5;"><div style="font-size:10px; letter-spacing:1.5px; font-weight:700; color:#CA3535;">REPORT</div><h3 style="margin:6px 0 6px 0; font-family:${SERIF}; font-size:17px; color:#171717;">What changed this quarter</h3><p style="margin:0; font-size:13px; line-height:1.6; color:#525252;">Add the first story with one fact, one number, and one link.</p></td>` +
                `<td valign="top" width="50%" style="padding-left:12px;"><div style="font-size:10px; letter-spacing:1.5px; font-weight:700; color:#CA3535;">INTERVIEW</div><h3 style="margin:6px 0 6px 0; font-family:${SERIF}; font-size:17px; color:#171717;">A conversation with the team</h3><p style="margin:0; font-size:13px; line-height:1.6; color:#525252;">Use the second column for a short quote or profile.</p></td>` +
              `</tr></table>` +
              `<div style="margin-top:18px;"><a href="https://example.com" target="_blank" style="font-size:13px; font-weight:700; color:#CA3535; text-decoration:none;">Continue reading →</a></div>` +
            `</td></tr>` +
          `</table>` +
        `</div>`,
    },

    eventAgenda: {
      label: 'Event Agenda',
      desc: 'Event header with timed agenda rows and RSVP button',
      subject: 'Event schedule and registration',
      html:
        `<div style="margin:0; padding:20px 10px; background-color:#ffffff; font-family:${SANS}; color:#171717;">` +
          `<table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" style="max-width:600px; margin:0 auto; background-color:#f6f6f7; border:1px solid #e5e5e5; border-radius:16px; border-collapse:separate;">` +
            `<tr><td style="background-color:#171717; border-top:4px solid #CA3535; border-radius:16px 16px 0 0; padding:26px 26px 24px 26px;">` +
              `<div style="font-size:11px; letter-spacing:2.4px; font-weight:700; color:#E7A2A2;">EVENT AGENDA</div>` +
              `<h1 style="margin:10px 0 8px 0; font-size:27px; line-height:1.2; font-weight:800; color:#ffffff;">Join us on March 14</h1>` +
              `<p style="margin:0; font-size:14px; line-height:1.6; color:#d4d4d4;">Hello {{name}}, here is the schedule for the afternoon. Doors open at 5:30 PM.</p>` +
            `</td></tr>` +
            `<tr><td style="padding:22px 26px 6px 26px;">` +
              `<table role="presentation" width="100%" cellpadding="11" cellspacing="0" style="background-color:#ffffff; border:1px solid #e5e5e5; border-radius:10px; font-size:14px; color:#404040; border-collapse:separate;">` +
                `<tr><td width="92" style="border-bottom:1px solid #efefef; font-weight:700; color:#CA3535;">5:30 PM</td><td style="border-bottom:1px solid #efefef;">Registration and welcome drinks</td></tr>` +
                `<tr><td style="border-bottom:1px solid #efefef; font-weight:700; color:#CA3535;">6:00 PM</td><td style="border-bottom:1px solid #efefef;">Opening session and project updates</td></tr>` +
                `<tr><td style="border-bottom:1px solid #efefef; font-weight:700; color:#CA3535;">7:00 PM</td><td style="border-bottom:1px solid #efefef;">Panel discussion and audience Q&amp;A</td></tr>` +
                `<tr><td style="font-weight:700; color:#CA3535;">8:00 PM</td><td>Reception and networking</td></tr>` +
              `</table>` +
            `</td></tr>` +
            `<tr><td style="padding:18px 26px 26px 26px;"><a href="https://example.com/rsvp" target="_blank" style="display:inline-block; background-color:#CA3535; color:#ffffff; font-size:14px; font-weight:700; text-decoration:none; padding:12px 28px; border-radius:8px;">Reserve a Seat →</a></td></tr>` +
          `</table>` +
        `</div>`,
    },

    testimonial: {
      label: 'Quote Spotlight',
      desc: 'Pull quote, attribution and supporting CTA',
      subject: 'What people are saying',
      html:
        `<div style="margin:0; padding:20px 10px; background-color:#ffffff; font-family:${SANS}; color:#171717;">` +
          `<table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" style="max-width:600px; margin:0 auto; background-color:#f6f6f7; border:1px solid #e5e5e5; border-radius:16px; border-collapse:separate;">` +
            `<tr><td align="center" style="padding:32px 34px 8px 34px;">` +
              `<div style="font-family:${SERIF}; font-size:56px; line-height:1; color:#CA3535;">&ldquo;</div>` +
              `<p style="margin:6px 0 16px 0; font-family:${SERIF}; font-size:23px; line-height:1.45; color:#171717;">The workshop gave me a clear plan for the next three months. I left with notes I still use every week.</p>` +
              `<div style="font-size:13px; font-weight:700; color:#171717;">Maya Flores</div>` +
              `<div style="font-size:12px; color:#6b7280;">Program participant, 2026 cohort</div>` +
            `</td></tr>` +
            `<tr><td style="padding:18px 34px 30px 34px; text-align:center;">` +
              `<p style="margin:0 0 18px 0; font-size:14px; line-height:1.65; color:#525252;">Hi {{name}}, applications for the next cohort are open until March 28. Add a sentence here about who should apply.</p>` +
              `<a href="https://example.com/apply" target="_blank" style="display:inline-block; background-color:#171717; color:#ffffff; font-size:14px; font-weight:700; text-decoration:none; padding:12px 28px; border-radius:8px;">See the Program Details →</a>` +
            `</td></tr>` +
          `</table>` +
        `</div>`,
    },

    metricStrip: {
      label: 'Number Highlights',
      desc: 'Three key figures above a short update and CTA',
      subject: 'The numbers behind the update',
      html: shell(
        `<div style="font-size:11px; letter-spacing:2px; font-weight:700; color:#CA3535;">YEAR IN REVIEW</div>` +
        `<h1 style="margin:8px 0 8px 0; font-size:25px; line-height:1.25; font-weight:800; color:#171717;">Hello {{name}}, here is the year in numbers</h1>` +
        `<p style="margin:0 0 18px 0; font-size:14px; line-height:1.65; color:#525252;">Replace these three figures with your own totals and add one line that explains each one.</p>` +
        `<table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" style="margin-bottom:18px;"><tr>` +
          `<td valign="top" width="33.33%" align="center" style="padding:14px 6px; background-color:#ffffff; border:1px solid #e5e5e5;"><div style="font-size:26px; font-weight:800; color:#CA3535;">48</div><div style="font-size:11px; color:#6b7280;">workshops held</div></td>` +
          `<td valign="top" width="33.33%" align="center" style="padding:14px 6px; background-color:#ffffff; border:1px solid #e5e5e5;"><div style="font-size:26px; font-weight:800; color:#171717;">12</div><div style="font-size:11px; color:#6b7280;">partner sites</div></td>` +
          `<td valign="top" width="33.33%" align="center" style="padding:14px 6px; background-color:#ffffff; border:1px solid #e5e5e5;"><div style="font-size:26px; font-weight:800; color:#171717;">900</div><div style="font-size:11px; color:#6b7280;">people trained</div></td>` +
        `</tr></table>` +
        `<p style="margin:0 0 18px 0; font-size:14px; line-height:1.65; color:#404040;">Use this paragraph to explain the result behind the numbers and what comes next.</p>` +
        `<a href="https://example.com/report" target="_blank" style="display:inline-block; background-color:#CA3535; color:#ffffff; font-size:14px; font-weight:700; text-decoration:none; padding:12px 26px; border-radius:8px;">Read the Annual Report →</a>`
      ),
    },

    faq: {
      label: 'FAQ and Contact',
      desc: 'Three common questions with a contact button',
      subject: 'Answers to common questions',
      html: shell(
        `<div style="font-size:11px; letter-spacing:2px; font-weight:700; color:#CA3535;">QUESTIONS</div>` +
        `<h1 style="margin:8px 0 8px 0; font-size:25px; line-height:1.25; font-weight:800; color:#171717;">Answers for {{name}}</h1>` +
        `<p style="margin:0 0 16px 0; font-size:14px; line-height:1.65; color:#525252;">The three questions below cover the details people ask about most.</p>` +
        `<div style="border-top:1px solid #e5e5e5; padding:14px 0;"><h3 style="margin:0 0 6px 0; font-size:15px; color:#171717;">How do I register?</h3><p style="margin:0; font-size:14px; line-height:1.65; color:#404040;">Use the button below or reply to this email with your name and number of guests.</p></div>` +
        `<div style="border-top:1px solid #e5e5e5; padding:14px 0;"><h3 style="margin:0 0 6px 0; font-size:15px; color:#171717;">When is the deadline?</h3><p style="margin:0; font-size:14px; line-height:1.65; color:#404040;">Registration closes on March 21 at 5:00 PM. Walk-ins are welcome if space allows.</p></div>` +
        `<div style="border-top:1px solid #e5e5e5; padding:14px 0;"><h3 style="margin:0 0 6px 0; font-size:15px; color:#171717;">Where do I send questions?</h3><p style="margin:0; font-size:14px; line-height:1.65; color:#404040;">Reply to this email or write to hello@example.com. We answer within one business day.</p></div>` +
        `<div style="padding-top:18px;"><a href="https://example.com/contact" target="_blank" style="display:inline-block; background-color:#171717; color:#ffffff; font-size:14px; font-weight:700; text-decoration:none; padding:12px 26px; border-radius:8px;">Ask a Question →</a></div>`
      ),
    },

    letterhead: {
      label: 'Formal Letter',
      desc: 'Letterhead, date, body copy and signature block',
      subject: 'A letter from our office',
      html:
        `<div style="margin:0; padding:20px 10px; background-color:#ffffff; font-family:${SANS}; color:#171717;">` +
          `<table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" style="max-width:620px; margin:0 auto; background-color:#ffffff; border:1px solid #d4d4d4; border-collapse:separate;">` +
            `<tr><td style="padding:30px 32px 12px 32px; border-bottom:2px solid #171717;">` +
              `<div style="font-family:${SERIF}; font-size:22px; font-weight:700; color:#171717;">Northstar Office</div>` +
              `<div style="margin-top:4px; font-size:11px; letter-spacing:1px; color:#6b7280;">14 HARBOR ROAD, SUITE 200 / HELLO@EXAMPLE.COM</div>` +
            `</td></tr>` +
            `<tr><td style="padding:24px 32px 8px 32px; font-size:14px; line-height:1.7; color:#404040;">` +
              `<p style="margin:0 0 18px 0; color:#6b7280;">March 14, 2026</p>` +
              `<p style="margin:0 0 16px 0;">Dear {{name}},</p>` +
              `<p style="margin:0 0 14px 0;">Write the purpose of the letter in the first paragraph. Name the decision, date, or request the reader needs to know.</p>` +
              `<p style="margin:0 0 18px 0;">Use the second paragraph for the details: what happens next, who to contact, and the deadline. Keep one idea per paragraph.</p>` +
              `<p style="margin:0 0 4px 0;">Sincerely,</p>` +
              `<p style="margin:0; font-weight:700; color:#171717;">Your Name</p>` +
              `<p style="margin:0; font-size:13px; color:#6b7280;">Role, Northstar Office</p>` +
            `</td></tr>` +
            `<tr><td style="padding:16px 32px 28px 32px; font-size:11px; line-height:1.5; color:#6b7280;">Reply to this message if you need a copy of this letter for your records.</td></tr>` +
          `</table>` +
        `</div>`,
    },
  };

  /* Extra sections inside every layout preset so each starts with real content */
  const LAYOUT_BOOSTS = {
    hero: {
      kicker: 'EVENT DETAILS', title: 'What the evening includes',
      details: [['Date', 'Friday, May 15'], ['Doors', '6:00 PM'], ['Program', '6:30 PM to 9:00 PM'], ['Venue', 'Northstar Hall']],
      points: ['Three short talks and a live demo table.', 'Dinner includes vegetarian and gluten-free options.', 'Bring a photo ID for check-in at the east lobby.'],
      noteTitle: 'Parking and access', note: 'The east lot has 40 free spaces and step-free entry from Harbor Road. Reply if you need a quiet seat or an accommodation.',
      contact: 'Questions about the evening? Reply to this email or write events@example.com.',
    },
    twoCol: {
      kicker: 'QUICK NOTES', title: 'Dates and next steps',
      details: [['Next update', 'Friday, April 3'], ['Send a story', 'Tuesday at noon'], ['Community call', 'Thursday, April 9']],
      points: ['Each update card should carry one fact and one clear next step.', 'Send a short story, photo or event date by Tuesday noon for the next issue.', 'Reply if a link is broken or a date needs correcting.'],
      noteTitle: 'Sharing this issue', note: 'Forward this email or share the sign-up link with anyone who wants the twice-monthly update.',
      contact: 'Updates team: updates@example.com.',
    },
    sidebar: {
      kicker: 'FROM THE TEAM', title: 'How to use this issue',
      details: [['Next issue', 'Friday, April 3'], ['Reply deadline', 'Tuesday at noon'], ['Corrections', 'news@example.com']],
      points: ['The main story stays short and focused on one decision or change.', 'The sidebar holds quick links for readers who want the short version.', 'Send corrections to the news desk by Tuesday noon so they run in the next issue.'],
      noteTitle: 'Share a story', note: 'Pitches under 100 words are easiest to review. Include who is affected and what changed.',
      contact: 'News desk: news@example.com.',
    },
    minimal: {
      kicker: 'PERSONAL NOTE', title: 'A few details before we talk',
      details: [['Reply by', 'Friday, March 27'], ['Meeting length', '30 minutes'], ['Best contact', 'Reply to this email']],
      points: ['Send any dates, budget or availability details before the call.', 'Bring one question you want to settle during the conversation.', 'If a time does not work, propose two windows that fit your week.'],
      noteTitle: 'Keep it simple', note: 'This note is short on purpose. Add only the details the reader needs to make a decision or reply.',
      contact: 'Questions? Reply to this email and you will get a response within one business day.',
    },
    digest: {
      kicker: 'DIGEST NOTES', title: 'Dates for your calendar',
      details: [['Next issue', 'Friday, April 3'], ['Submission cutoff', 'Tuesday at noon'], ['Archive', 'Community updates page']],
      points: ['Keep each numbered item to two or three sentences.', 'Put the date, cost or decision in the first line.', 'Reply with a correction before noon Tuesday to reach the next issue.'],
      noteTitle: 'Reading time', note: 'The full digest is designed to scan in under two minutes. The archive page groups past issues by month.',
      contact: 'Digest editor: digest@example.com.',
    },
    featureSplit: {
      kicker: 'DETAILS AND SUPPORT', title: 'What you get with the update',
      details: [['Availability', 'All paid workspaces'], ['Setup time', 'Under 10 minutes'], ['Support', 'Weekday email support'], ['Rollout', 'Complete by Thursday']],
      points: ['Saved views and exports are available from the main menu.', 'Setup takes three clicks and no downtime.', 'Reply if a saved view looks empty and the team will check the filter with you.'],
      noteTitle: 'Migration window', note: 'Old shared links keep working for 30 days. Replace them with expiring links before the window closes.',
      contact: 'Product support: support@example.com.',
    },
    magazine: {
      kicker: 'EDITOR NOTE', title: 'About this issue',
      details: [['Issue date', 'March 14, 2026'], ['Next issue', 'June 12, 2026'], ['Corrections', 'briefing@example.com'], ['Letters', '200 words max']],
      points: ['The cover story follows one change from decision to result.', 'The interview is edited for length and checked with the speaker.', 'Send corrections or a letter by Friday before the next issue closes.'],
      noteTitle: 'Reprints and sharing', note: 'Forward this issue or quote up to two paragraphs with a link back to the briefing page.',
      contact: 'Editorial desk: briefing@example.com.',
    },
    eventAgenda: {
      kicker: 'BEFORE YOU ARRIVE', title: 'Venue and arrival notes',
      details: [['Venue', 'Northstar Hall, 14 Harbor Road'], ['Doors', '5:30 PM'], ['Access', 'Step-free from Harbor Road'], ['Contact', 'events@example.com']],
      points: ['Registration is in the east lobby and closes 15 minutes before the opening session.', 'Dinner includes vegetarian and gluten-free options; ask a host at the door.', 'The last shuttle to Harbor Station leaves 20 minutes after the closing session.'],
      noteTitle: 'Session changes', note: 'If a room or time changes, an update is sent by 6:00 PM the evening before and signs at the door show the new room.',
      contact: 'Event desk: events@example.com.',
    },
    testimonial: {
      kicker: 'PROGRAM DETAILS', title: 'Key dates and support',
      details: [['Applications close', 'March 28, 2026'], ['Cohort start', 'April 13, 2026'], ['Weekly time', '4 to 6 hours'], ['Support', 'Mentor check-ins every two weeks']],
      points: ['The cohort has 20 seats with one mentor for every five people.', 'Sessions run on Tuesday evenings and are recorded for anyone who misses one.', 'A short application takes about 15 minutes and does not need a formal proposal.'],
      noteTitle: 'Who should apply', note: 'The program is for people starting a community project or moving an existing one through a clear next step. No prior cohort experience is needed.',
      contact: 'Program desk: program@example.com.',
    },
    metricStrip: {
      kicker: 'METHOD AND SOURCES', title: 'How these figures were counted',
      details: [['Reporting period', 'January to December 2025'], ['Source', 'Program attendance records'], ['Last updated', 'March 10, 2026'], ['Questions', 'report@example.com']],
      points: ['Workshops held counts sessions with at least eight attendees.', 'Partner sites are counted once per year, even when they host several sessions.', 'People trained counts unique attendees who completed at least one session.'],
      noteTitle: 'Data notes', note: 'Two partner sites submitted late attendance sheets, which were added on March 4 before the figures were locked.',
      contact: 'Research desk: report@example.com.',
    },
    faq: {
      kicker: 'STILL NEED HELP', title: 'Contact and response times',
      details: [['Email', 'hello@example.com'], ['Phone hours', 'Weekdays, 9:00 AM to 5:00 PM'], ['Response time', 'One business day'], ['In person', '14 Harbor Road, front desk']],
      points: ['Include your registration name and email in any message about a booking.', 'Urgent changes within 24 hours are best sent by phone during desk hours.', 'Accessibility requests are answered within one business day and kept private.'],
      noteTitle: 'Before you write', note: 'The full FAQ page has answers about refunds, transfers, parking and accessibility at each venue.',
      contact: 'Front desk: hello@example.com.',
    },
    letterhead: {
      kicker: 'NEXT STEPS', title: 'What happens after this letter',
      details: [['Reply by', 'Friday, March 27'], ['Decision date', 'Friday, April 3'], ['Contact', 'hello@example.com'], ['Reference', 'Letter / March 14']],
      points: ['Reply to this email with any corrections to dates, names or amounts.', 'The final version is sent on April 3 for your records.', 'Keep this reference number for any follow-up by phone or email.'],
      noteTitle: 'Records and copies', note: 'A PDF copy is available from the front desk or by reply. Let us know if you need a large-print version.',
      contact: 'Office desk: hello@example.com.',
    },
  };

  Object.entries(LAYOUT_BOOSTS).forEach(([key, def]) => {
    const layout = GM.LAYOUT_PRESETS[key];
    if (!layout) return;
    layout.html = insertIntoCard(layout.html, boostBlock(def));
  });

  /* Visual identity metadata for the built-in business templates (card themes + badges) */
  const UTILITY_THEMES = {
    launch: { key: 'launch', className: 'tpl-launch', badge: '◆', accent: '#CA3535' },
    newsletter: { key: 'newsletter', className: 'tpl-newsletter', badge: '▤', accent: '#5aa9ff' },
    blank: { key: 'blank', className: 'tpl-blank', badge: '＋', accent: '#a3a3a3' },
    announcement: { key: 'announcement', className: 'tpl-announcement', badge: '!', accent: '#ff4d80' },
    thankyou: { key: 'thankyou', className: 'tpl-thankyou', badge: '♥', accent: '#ff8fab' },
    recruitment: { key: 'recruitment', className: 'tpl-recruitment', badge: '✦', accent: '#ffb800' },
    eventInvite: { key: 'eventInvite', className: 'tpl-event', badge: '◈', accent: '#8f9dff' },
    reminder: { key: 'reminder', className: 'tpl-reminder', badge: '◷', accent: '#ffb800' },
    partnership: { key: 'partnership', className: 'tpl-partnership', badge: '❖', accent: '#34d399' },
    followup: { key: 'followup', className: 'tpl-followup', badge: '✓', accent: '#39f114' },
    productUpdate: { key: 'productUpdate', className: 'tpl-product', badge: '◈', accent: '#5aa9ff' },
    webinar: { key: 'webinar', className: 'tpl-webinar', badge: '▶', accent: '#60a5fa' },
    feedback: { key: 'feedback', className: 'tpl-feedback', badge: '?', accent: '#a78bfa' },
    welcome: { key: 'welcome', className: 'tpl-welcome', badge: '＋', accent: '#34d399' },
    invoice: { key: 'invoice', className: 'tpl-invoice', badge: '▤', accent: '#fb7185' },
    press: { key: 'press', className: 'tpl-press', badge: '!', accent: '#f97316' },
    donation: { key: 'donation', className: 'tpl-donation', badge: '♥', accent: '#fbbf24' },
    serviceNotice: { key: 'serviceNotice', className: 'tpl-service', badge: '!', accent: '#38bdf8' },
  };

  Object.entries(UTILITY_THEMES).forEach(([key, theme]) => {
    const tpl = GM.SAMPLE_TEMPLATES[key];
    if (!tpl) return;
    tpl.category = 'business';
    tpl.theme = theme;
  });

  GM.DEFAULT_TEMPLATE_KEY = 'launch';
})();
