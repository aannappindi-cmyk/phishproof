import type { ScamType } from "./ai";

export type Lesson = {
  slug: string;
  title: string;
  minutes: number;
  summary: string;
  sections: { heading: string; paragraphs: string[]; bullets?: string[] }[];
  example?: { caption: string; lines: string[] };
  quiz: { q: string; options: string[]; answer: number; why: string }[];
  relatedTypes: ScamType[];
};

export const LESSONS: Lesson[] = [
  {
    slug: "check-the-sender",
    title: "Check the sender, not the name",
    minutes: 4,
    summary: "Display names are free to fake. The address and domain behind them are what count.",
    relatedTypes: ["account_security", "financial_aid", "officer_impersonation"],
    sections: [
      {
        heading: "The name is a costume",
        paragraphs: [
          "Every email has two parts in the From line: a display name (\"Financial Aid Office\") and an actual address (finaid@stateu.edu). Anyone can set the display name to anything. Most phones only show the display name until you tap it, which is exactly what scammers count on.",
          "Before you act on any message that asks you to do something, open the full sender details and read the address.",
        ],
      },
      {
        heading: "How lookalike domains work",
        paragraphs: [
          "The part after the @ is the domain. Real university offices send from the university's domain or a subdomain of it, like registrar.stateu.edu. Scammers register domains that look close enough at a glance:",
        ],
        bullets: [
          "Extra words: stateu-finaid.com, stateu.edu-portal.net (the real domain is what comes right before .com or .net)",
          "Swapped letters: statue.edu, staetu.edu",
          "Different endings: stateu.co, stateu.org when the school uses .edu",
          "Free mail claiming to be official: stateu.finaid@gmail.com",
        ],
      },
      {
        heading: "Read domains right to left",
        paragraphs: [
          "The trick that catches the most people is a real name placed at the start of a fake domain: login.stateu.edu.account-verify.com belongs to account-verify.com, not to stateu.edu. Start at the end of the domain and read backwards until the first dot after the ending. That pair is the owner.",
        ],
      },
    ],
    example: {
      caption: "Same display name, different owners",
      lines: [
        "Financial Aid Office <aid@finaid.stateu.edu>   → owned by stateu.edu",
        "Financial Aid Office <aid@stateu-finaid.com>    → owned by stateu-finaid.com",
        "Financial Aid Office <aid@stateu.edu.refunds.io> → owned by refunds.io",
      ],
    },
    quiz: [
      {
        q: "An email shows \"IT Help Desk\" as the sender. What should you check first?",
        options: ["The logo in the email", "The full email address behind the name", "Whether it says \"urgent\"", "The time it was sent"],
        answer: 1,
        why: "The display name can be set to anything. The address, and especially its domain, tells you who actually sent it.",
      },
      {
        q: "Who owns the domain in support@stateu.edu.secure-login.net?",
        options: ["stateu.edu", "secure-login.net", "support", "It's shared by both"],
        answer: 1,
        why: "Read from the right: the domain is secure-login.net. Everything before it is just a label its owner chose.",
      },
      {
        q: "Your club president's name appears on an email from a Gmail address you've never seen. What's the safest move?",
        options: [
          "Reply asking if it's really them",
          "Message them on the channel your club normally uses",
          "Do what it says if the request is small",
          "Forward it to the whole club",
        ],
        answer: 1,
        why: "Replying goes straight to the scammer. Verify through a channel you already trust, like the club group chat or their known number.",
      },
      {
        q: "Which sender is most likely real for a school called State University (stateu.edu)?",
        options: ["registrar@stateu-edu.com", "registrar@stateu.edu", "stateu.registrar@outlook.com", "registrar@stateu.co"],
        answer: 1,
        why: "Only registrar@stateu.edu is on the school's own domain. The others are lookalikes or free mail accounts.",
      },
    ],
  },
  {
    slug: "urgency-and-pressure",
    title: "Urgency, fear and offers too good to be true",
    minutes: 4,
    summary: "Scams work by rushing you past your own judgment. Pressure is a signal, not a reason to act.",
    relatedTypes: ["account_security", "financial_aid", "job_offer", "textbook_deal"],
    sections: [
      {
        heading: "Why scammers rush you",
        paragraphs: [
          "Almost every scam has a clock on it: your account closes in 24 hours, the refund expires today, the apartment has three other people interested. Time pressure stops you from doing the one thing that defeats nearly every scam, which is checking with the real sender.",
          "Legitimate organizations do send deadlines, but they rarely threaten you, and they never make the deadline depend on clicking a specific link right now.",
        ],
      },
      {
        heading: "The emotional levers",
        paragraphs: ["Watch for messages designed to make you feel something strongly before you think:"],
        bullets: [
          "Fear: \"Unusual sign-in detected\", \"Your enrollment will be cancelled\"",
          "Greed or relief: \"You're owed a $1,240 tuition refund\", \"Remote internship, $35/hr, no interview\"",
          "Guilt or helpfulness: \"I'm stuck in a meeting and need a quick favor\"",
          "Scarcity: \"Only 2 tickets left at this price\"",
        ],
      },
      {
        heading: "The 60-second rule",
        paragraphs: [
          "When a message makes you feel urgency, wait one minute and ask: if this were real, how would I check it without using anything in this message? Then do that. Open the official app, type the website address yourself, or contact the person through a channel you already use.",
        ],
      },
    ],
    quiz: [
      {
        q: "An email says your student account will be deleted in 2 hours unless you confirm your password. What does the deadline tell you?",
        options: [
          "It's real, schools have strict deadlines",
          "It's designed to stop you from checking",
          "You should reply and ask for more time",
          "Nothing, deadlines are normal",
        ],
        answer: 1,
        why: "Extreme short deadlines tied to a link are a classic pressure tactic. Real IT departments don't delete accounts on a two-hour notice by email.",
      },
      {
        q: "A recruiter offers a remote job at $40/hour with no interview and asks you to deposit a check to buy equipment. What's going on?",
        options: ["A great opportunity", "A fake check scam", "Normal onboarding", "A background check"],
        answer: 1,
        why: "The check bounces days later, after you've sent real money for \"equipment\". Real employers don't pay you before you start so you can buy from their vendor.",
      },
      {
        q: "What's the best response to an urgent message you're unsure about?",
        options: [
          "Act fast, then double-check later",
          "Check through an official channel you find yourself",
          "Click the link to see if it looks legit",
          "Reply to the sender to confirm",
        ],
        answer: 1,
        why: "Going around the message, to the real app, site or person, defeats nearly every phishing attempt.",
      },
      {
        q: "Which of these is the strongest red flag?",
        options: [
          "A reminder that registration opens Monday",
          "\"Verify within 30 minutes or lose access permanently\"",
          "A newsletter with a link to the club website",
          "A receipt for something you just bought",
        ],
        answer: 1,
        why: "A threat of permanent loss on a tiny deadline is pressure, not information.",
      },
    ],
  },
  {
    slug: "links-and-attachments",
    title: "Links and attachments: look before you click",
    minutes: 5,
    summary: "The words on a link and where it actually goes are two separate things. So are a file's icon and what it does.",
    relatedTypes: ["account_security", "package_delivery", "financial_aid"],
    sections: [
      {
        heading: "Link text lies",
        paragraphs: [
          "A link can say \"stateu.edu/login\" and take you somewhere completely different. On a computer, hover over the link without clicking and read the address that appears in the corner of the window. On a phone, press and hold the link to preview the address.",
          "Apply the same domain rule from the sender lesson: read the domain right to left and find the real owner.",
        ],
      },
      {
        heading: "Signs a link is unsafe",
        paragraphs: [],
        bullets: [
          "The destination domain doesn't match the organization the message claims to be from",
          "Link shorteners (bit.ly, tinyurl) in messages about accounts or money",
          "A login page reached from a message, rather than one you navigated to yourself",
          "QR codes in emails or flyers asking you to sign in or pay (a QR code is just a link you can't read)",
        ],
      },
      {
        heading: "Attachments",
        paragraphs: [
          "Unexpected attachments are the other way in. Be suspicious of invoices, \"documents shared with you\", and résumés you didn't ask for. Files ending in .html, .htm, .zip, .iso or .exe, and Office files that ask you to \"Enable content\" or \"Enable macros\", are the most common ways malware gets in.",
          "A \"shared document\" that makes you sign in before you can see it is usually a password-stealing page.",
        ],
      },
    ],
    example: {
      caption: "What you see vs. where it goes",
      lines: ["Visible text:  Sign in to StateU Portal", "Destination:   https://stateu-portal.login-verify.co/auth"],
    },
    quiz: [
      {
        q: "How do you check where a link goes on a phone?",
        options: ["Tap it quickly", "Press and hold to preview the address", "Screenshot it", "You can't"],
        answer: 1,
        why: "A long press shows the real destination without opening it.",
      },
      {
        q: "An email's button says \"View your refund\". The address is https://stateu.refund-center.co/view. Who owns it?",
        options: ["stateu", "refund-center.co", "The financial aid office", "Nobody"],
        answer: 1,
        why: "Reading right to left, the domain is refund-center.co. The word \"stateu\" at the front is decoration.",
      },
      {
        q: "Which attachment is most dangerous?",
        options: ["club_minutes.pdf from your secretary, expected", "Invoice_4471.html from an unknown sender", "A photo from a friend", "A calendar invite you requested"],
        answer: 1,
        why: "An unexpected .html \"invoice\" usually opens a fake login page right in your browser.",
      },
      {
        q: "A flyer in the student center has a QR code to \"claim your free parking pass\" by logging in. What should you do?",
        options: [
          "Scan it, QR codes are safe",
          "Go to the parking office's site yourself instead",
          "Scan it but use a fake password",
          "Share it with friends",
        ],
        answer: 1,
        why: "A QR code is a hidden link. If you need to log in somewhere, get there yourself.",
      },
    ],
  },
  {
    slug: "payment-scams",
    title: "Gift cards, Venmo and \"accidental\" payments",
    minutes: 4,
    summary: "If someone wants money in a form that can't be reversed, slow down. That's the whole point of asking for it that way.",
    relatedTypes: ["payment_app", "club_dues", "textbook_deal", "job_offer"],
    sections: [
      {
        heading: "Irreversible payment is the goal",
        paragraphs: [
          "Scammers prefer gift cards, Venmo, Zelle, Cash App, wire transfers and crypto because once the money moves, it is very hard to get back. Legitimate organizations, including your school and your club, have official ways to collect money and don't ask for gift card codes.",
        ],
      },
      {
        heading: "Common patterns",
        paragraphs: [],
        bullets: [
          "\"I sent you $300 by accident, please send it back.\" The original payment came from a stolen account or will be reversed, and your refund is real money gone.",
          "Dues or event payments to a personal account that isn't the treasurer's usual one",
          "Sublets, concert tickets or textbooks that need a deposit before you can see them",
          "\"Buy gift cards for a client, I'll reimburse you\" from a boss or club officer",
        ],
      },
      {
        heading: "What to do instead",
        paragraphs: [
          "For a mystery payment, don't send anything back. Contact the payment app through the app itself and let them reverse it. For dues, pay only through the method your club announced in a meeting or official channel. For marketplaces, see the item or apartment in person before paying, and use a payment method with buyer protection.",
        ],
      },
    ],
    quiz: [
      {
        q: "A stranger Venmos you $250, then texts \"sorry wrong person, can you send it back?\" What should you do?",
        options: ["Send it back right away", "Contact Venmo support through the app and don't send anything", "Send back half", "Block them and keep it"],
        answer: 1,
        why: "The original payment is often from a stolen card and will be clawed back, so your \"refund\" would come out of your own money. Let the app handle it.",
      },
      {
        q: "Your club treasurer usually collects dues on the club's official account. A text says to pay a new personal Zelle instead. Best move?",
        options: ["Pay, it's the treasurer", "Ask the treasurer in person or in the club's group chat", "Pay a smaller amount to test", "Reply to the text to confirm"],
        answer: 1,
        why: "A change in how money is collected is a big red flag. Confirm through a channel you already trust.",
      },
      {
        q: "Why do scammers ask for gift cards?",
        options: ["They are easy to trace", "They can't easily be reversed or traced", "Stores require it", "They are cheaper"],
        answer: 1,
        why: "Once you share the code, the money is gone and is very hard to recover.",
      },
      {
        q: "Which payment request is most likely legitimate?",
        options: [
          "A sublet that needs a deposit before you can tour it",
          "Dues paid through the payment link announced at your club meeting",
          "A boss asking for Apple gift cards over text",
          "A ticket seller who only accepts Zelle",
        ],
        answer: 1,
        why: "The club's announced payment method is the official channel. The others are classic scam setups.",
      },
    ],
  },
  {
    slug: "impersonation",
    title: "When the scammer pretends to be someone you know",
    minutes: 4,
    summary: "Messages that seem to come from your club president, professor or manager are among the most effective scams.",
    relatedTypes: ["officer_impersonation", "club_dues", "job_offer"],
    sections: [
      {
        heading: "Why it works",
        paragraphs: [
          "Club rosters, officer names and email formats are often public on websites and social media. A scammer can write as your president, use their name as the display name, and ask for something small and believable. You want to help someone you know, and that's what they're counting on.",
        ],
      },
      {
        heading: "The script",
        paragraphs: ["Impersonation messages tend to follow the same steps:"],
        bullets: [
          "Opening: \"Are you available? I need a quick favor.\" (no details, to see if you'll engage)",
          "Excuse: they're in a meeting, traveling or can't take calls",
          "Ask: gift cards, a payment, a login code, or updating payment or direct-deposit info",
          "Secrecy: \"Keep this between us, it's a surprise for the team\"",
        ],
      },
      {
        heading: "Verify out of band",
        paragraphs: [
          "Out of band means through a different channel than the message came on. If the \"president\" emails you, text them at the number you already have, or ask in the club group chat. Never use contact details provided in the suspicious message itself.",
        ],
      },
    ],
    quiz: [
      {
        q: "Your professor's name emails from a personal address: \"Are you on campus? I need a favor, can't talk, in a meeting.\" What is this likely the start of?",
        options: ["A research opportunity", "An impersonation scam", "A class cancellation", "An extension request"],
        answer: 1,
        why: "A vague favor plus \"can't talk\" is the classic opener. The next message usually asks for gift cards.",
      },
      {
        q: "What does verifying \"out of band\" mean?",
        options: [
          "Replying to the same message",
          "Checking through a different, trusted channel",
          "Asking the sender for ID",
          "Waiting a day",
        ],
        answer: 1,
        why: "If the account is fake or hacked, replying reaches the scammer. A separate channel reaches the real person.",
      },
      {
        q: "Which request from a \"club officer\" should worry you most?",
        options: [
          "Reminder about Thursday's meeting",
          "\"Text me the 6-digit code you just received\"",
          "Link to the club's public photo album",
          "Poll about the next event date",
        ],
        answer: 1,
        why: "Login codes are keys to your accounts. Nobody legitimate needs you to forward one.",
      },
      {
        q: "The \"president\" asks you to keep the request secret as a surprise. Why does that matter?",
        options: ["It's a nice gesture", "Secrecy stops you from checking with anyone", "It's required by the club", "It means it's urgent"],
        answer: 1,
        why: "Asking for secrecy isolates you from the people who would tell you it's a scam.",
      },
    ],
  },
  {
    slug: "text-message-scams",
    title: "Text message scams (smishing) and login codes",
    minutes: 4,
    summary: "Texts feel personal and get read fast, which makes them a favorite channel for scams.",
    relatedTypes: ["package_delivery", "payment_app", "account_security"],
    sections: [
      {
        heading: "What smishing looks like",
        paragraphs: ["Smishing is phishing by SMS. The most common versions:"],
        bullets: [
          "Package delivery: \"Your parcel is held, pay a $1.99 redelivery fee\"",
          "Toll or parking: \"Unpaid toll balance, avoid a late fee\"",
          "Bank or payment app fraud alerts with a link",
          "Wrong-number openers (\"Hey is this Sam?\") that turn into a friendship, then an investment pitch",
        ],
      },
      {
        heading: "Never share a login code",
        paragraphs: [
          "Two-factor codes are the last thing standing between a scammer with your password and your account. A common trick: the scammer triggers a code to your phone, then texts or calls pretending to be support (\"we sent you a code to verify your identity, read it back\"). If anyone asks for a code that was sent to you, it's a scam, every time.",
          "Likewise, if you get push notifications asking you to approve a sign-in you didn't start, deny them and change your password.",
        ],
      },
      {
        heading: "Handling suspicious texts",
        paragraphs: [
          "Don't tap links and don't reply, not even STOP, which confirms your number is active. Check the claim in the real app or website. Then report it: forward the text to 7726 (SPAM) in the US, and use your phone's \"Report junk\" option.",
        ],
      },
    ],
    quiz: [
      {
        q: "A text says your package can't be delivered until you pay a $1.99 fee at a link. What should you do?",
        options: ["Pay, it's only $1.99", "Check tracking in the carrier's app or site yourself", "Reply asking for details", "Tap the link to see who it's from"],
        answer: 1,
        why: "The small fee is bait to get your card number. Real tracking is in the carrier's app or the store you ordered from.",
      },
      {
        q: "Someone claiming to be your bank texts: \"We sent a code to verify you, please reply with it.\" What is this?",
        options: ["Normal verification", "An attempt to take over your account", "A bank survey", "A delivery notice"],
        answer: 1,
        why: "Your bank will never ask you to read a code back. The scammer is logging in as you and needs that code.",
      },
      {
        q: "Why shouldn't you reply STOP to a scam text?",
        options: ["It costs money", "It confirms your number is active", "It's illegal", "It deletes your messages"],
        answer: 1,
        why: "A reply tells them a real person reads that number, which can mean more scam texts.",
      },
      {
        q: "You get repeated pushes asking you to approve a login you didn't start. Best response?",
        options: ["Approve one to make them stop", "Deny them and change your password", "Ignore them forever", "Turn off two-factor"],
        answer: 1,
        why: "Someone has your password and is hoping you'll tap approve. Deny, then change the password.",
      },
    ],
  },
  {
    slug: "if-you-clicked",
    title: "If you already clicked: what to do next",
    minutes: 3,
    summary: "Everyone slips eventually. Acting fast in the first hour limits the damage.",
    relatedTypes: ["account_security", "financial_aid", "payment_app", "package_delivery"],
    sections: [
      {
        heading: "Don't hide it",
        paragraphs: [
          "Scams succeed because they're designed by people who do this full time. Clicking doesn't make you careless. What matters is acting quickly, and telling the right people so they can help and warn others.",
        ],
      },
      {
        heading: "Do these in order",
        paragraphs: [],
        bullets: [
          "If you entered a password: change it right away on the real site, and on any other site where you use the same password.",
          "Turn on two-factor authentication if it isn't on, and sign out of other sessions.",
          "If you entered card or bank details: call the number on the back of your card and freeze or replace it.",
          "If you sent money through an app: report it in the app immediately; speed matters.",
          "If you downloaded a file: disconnect from Wi-Fi and contact your school's IT help desk.",
          "Report the message to IT or your club's officers so they can warn everyone else.",
        ],
      },
      {
        heading: "Watch for follow-ups",
        paragraphs: [
          "After a successful scam, people often get \"recovery\" scams: someone offering to get your money back for a fee. Legitimate recovery doesn't require paying a stranger.",
        ],
      },
    ],
    quiz: [
      {
        q: "You typed your school password into a fake login page. What's the first thing to do?",
        options: ["Wait and see", "Change the password on the real site", "Delete the email", "Tell no one"],
        answer: 1,
        why: "Changing it quickly locks the scammer out before they use it.",
      },
      {
        q: "You reused that password on other sites. Now what?",
        options: ["Nothing", "Change it on every site where you used it", "Only change it on the school site", "Make it one character longer"],
        answer: 1,
        why: "Scammers try stolen passwords on many popular sites. Every reuse is another open door.",
      },
      {
        q: "You entered your debit card number on a scam site. Who do you call?",
        options: ["The scam site", "The number on the back of your card", "A recovery service from a pop-up ad", "Nobody, it's too late"],
        answer: 1,
        why: "Your bank can freeze the card and dispute charges. Use the number you already have, not one from a message.",
      },
      {
        q: "A week later someone offers to recover your lost money for a $200 fee. This is:",
        options: ["A helpful service", "A recovery scam", "Required by law", "Your bank"],
        answer: 1,
        why: "People who were scammed once are targeted again. Real recovery goes through your bank or the payment app.",
      },
    ],
  },
];

// Every answer above is written as option 1 for readability. Shuffle the
// options deterministically so the right answer isn't always in the same spot.
function seededOrder(seed: string, n: number): number[] {
  let h = 2166136261;
  for (const ch of seed) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  const order = [...Array(n).keys()];
  for (let i = n - 1; i > 0; i--) {
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    const j = Math.abs(h) % (i + 1);
    [order[i], order[j]] = [order[j], order[i]];
  }
  return order;
}
for (const lesson of LESSONS) {
  for (const item of lesson.quiz) {
    const order = seededOrder(item.q, item.options.length);
    const correct = item.options[item.answer];
    item.options = order.map((i) => item.options[i]);
    item.answer = item.options.indexOf(correct);
  }
}

export function getLesson(slug: string): Lesson | undefined {
  return LESSONS.find((l) => l.slug === slug);
}

/** The best lesson for someone who struggles with a scam type. */
export function lessonForType(type: string): Lesson {
  return LESSONS.find((l) => l.relatedTypes[0] === type) ?? LESSONS.find((l) => l.relatedTypes.includes(type as ScamType)) ?? LESSONS[0];
}
