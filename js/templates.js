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
          `<tr><td align="center" style="padding-bottom:18px;"><img src="${A.bannerWide}" alt="G-Mailman banner" width="552" style="width:100%; max-width:552px; border-radius:10px; display:block;"${ONERR}></td></tr>` +
          `<tr><td align="center" style="padding-bottom:10px;"><h1 style="margin:0; font-size:27px; line-height:1.25; font-weight:800; color:#171717;">Hi {{name}}, you're invited!</h1></td></tr>` +
          `<tr><td style="padding-bottom:8px;">` +
            `<p style="margin:0 0 14px 0; font-size:15px; line-height:1.65; color:#404040;">We are launching something new and we would love for you to be there. Join us for an evening of announcements, live demos, and a first look at what we have been building.</p>` +
            `<p style="margin:0 0 14px 0; font-size:15px; line-height:1.65; color:#404040;">Save the date: <strong>Friday, 7:00 PM</strong> at <strong>Northstar Hall</strong>. Doors open thirty minutes early for registration and networking.</p>` +
            `<p style="margin:0 0 22px 0; font-size:15px; line-height:1.65; color:#404040;">We hope you can make it, <strong>{{name}}</strong>!</p>` +
          `</td></tr>` +
          `<tr><td align="center"><a href="https://example.com/rsvp" target="_blank" style="display:inline-block; background-color:#CA3535; color:#ffffff; font-size:14px; font-weight:700; letter-spacing:0.6px; text-decoration:none; padding:13px 30px; border-radius:8px;">RSVP Now →</a></td></tr>` +
        `</table>` +
        `<p style="margin:18px 0 0 0; text-align:center; font-size:11px; letter-spacing:1.6px; color:#8a8a92;">G-MAILMAN / GMAIL PUB SENDER</p>`,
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
            `<tr><td style="padding:20px 20px 4px 20px;"><img src="${A.bannerWide}" alt="G-Mailman header" width="560" style="width:100%; max-width:560px; border-radius:10px; display:block;"${ONERR}></td></tr>` +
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
            `<tr><td align="center" style="padding:14px 20px 20px 20px;"><img src="${A.footerStrip}" alt="G-Mailman footer" width="560" style="width:100%; max-width:560px; border-radius:10px; display:block;"${ONERR}></td></tr>` +
          `</table>` +
        `</div>`,
    },

    blank: {
      label: 'Blank / Custom Message',
      desc: 'Start fresh with a clean card and {{name}} greeting',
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
            `<tr><td align="center" style="padding:28px 28px 8px 28px;"><h1 style="margin:0 0 12px 0; font-size:29px; line-height:1.2; font-weight:800; color:#171717;">Hello, {{name}}!</h1><p style="margin:0; font-size:15px; line-height:1.7; color:#525252; max-width:470px;">Add your main message here. The hero layout puts the banner and headline first. It is ideal for invitations and big announcements.</p></td></tr>` +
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
              `<p style="margin:0 0 14px 0; font-size:15px; line-height:1.75; color:#404040;">Write your personal note here. The minimal layout is ideal for thank-you messages, quick reminders, and one-on-one follow-ups.</p>` +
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
  };

  /* Visual identity metadata for the 10 utility templates (card themes + badges) */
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
  };

  Object.entries(UTILITY_THEMES).forEach(([key, theme]) => {
    const tpl = GM.SAMPLE_TEMPLATES[key];
    if (!tpl) return;
    tpl.category = 'business';
    tpl.theme = theme;
  });

  GM.DEFAULT_TEMPLATE_KEY = 'launch';
})();
