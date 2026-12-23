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
