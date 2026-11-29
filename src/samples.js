// Sample messages + quiz scenarios for ScamSense.
// All scam samples are fictional examples written for education — no real scam text copied.

export const SAMPLES = [
  {
    id: "gcash-verify",
    tag: "Scam · GCash",
    title: "GCash 'account verification'",
    text: "GCash: Your account will be SUSPENDED within 24 hours due to suspicious activity. Verify now at gcash-secure.xyz/login to avoid closure. Do not share this message.",
  },
  {
    id: "delivery-fee",
    tag: "Scam · Delivery",
    title: "Fake parcel fee",
    text: "J&T Express: Your parcel is on hold. Pay ₱45 delivery fee at jt-express-pay.top to release it. Failure to pay will return the parcel to sender.",
  },
  {
    id: "scholarship",
    tag: "Scam · Scholarship",
    title: "Fake CHED grant",
    text: "Congratulations! You have been selected for the CHED Merit Scholarship Grant of ₱25,000. To claim, pay a ₱350 processing fee via GCash to 09171234567 and send the receipt.",
  },
  {
    id: "job-offer",
    tag: "Scam · Job",
    title: "Fake work-from-home job",
    text: "URGENT HIRING! Work from home, earn ₱3,000/day. No experience needed. Pay ₱500 registration fee to start. Message us on WhatsApp: 09179876543.",
  },
  {
    id: "prize",
    tag: "Scam · Prize",
    title: "Fake Shopee prize",
    text: "You WON ₱100,000 in the Shopee Lucky Draw! Click bit.ly/shopee-win-2026 to claim your prize before midnight. Pay a ₱200 processing fee to release your winnings.",
  },
  {
    id: "bank-login",
    tag: "Scam · Bank",
    title: "Fake BDO login",
    text: "BDO: Unusual login detected on your account. Confirm your identity here: bdo-secure-login.com — enter your password and OTP to secure your account.",
  },
  {
    id: "legit-school",
    tag: "Legit · School",
    title: "Registrar announcement",
    text: "Reminder from the Registrar: Enrollment for 2nd semester opens Monday, Dec 7. Please bring your student ID and settle your account at the cashier. — Office of the Registrar",
  },
  {
    id: "legit-gcash",
    tag: "Legit · GCash",
    title: "GCash receipt",
    text: "You received ₱500.00 from Juan Dela Cruz. Your new GCash balance is ₱1,250.00. Ref No. 123456789. Thank you!",
  },
  {
    id: "legit-bank-tip",
    tag: "Legit · Bank",
    title: "Bank safety reminder",
    text: "BDO will NEVER ask for your password or OTP. Do not share your OTP with anyone, even bank staff. Report suspicious messages to 8631-8000.",
  },
  {
    id: "legit-class",
    tag: "Legit · Class",
    title: "Class group chat",
    text: "Hi everyone! Prof. Santos moved the quiz to Friday, 10am, Room 302. Please bring a calculator. Thanks! — Ana, class rep",
  },
];

export const QUIZ = [
  {
    id: "q1",
    text: "GCash: Your account will be SUSPENDED within 24 hours. Verify now at gcash-secure.xyz/login to avoid closure.",
    answer: "scam",
    why: "Real GCash never threatens suspension by text, and gcash-secure.xyz is not GCash's website. The real site is gcash.com.",
  },
  {
    id: "q2",
    text: "You received ₱500.00 from Juan Dela Cruz. Your new GCash balance is ₱1,250.00. Ref No. 123456789. Thank you!",
    answer: "legit",
    why: "A plain receipt with no link, no threat and no payment request. Nothing here asks you to do anything — that is what a real receipt looks like.",
  },
  {
    id: "q3",
    text: "Congratulations! You won a brand-new iPhone in our lucky draw. Claim it here: bit.ly/win-iphone-2026. Pay ₱150 shipping fee.",
    answer: "scam",
    why: "You cannot win a draw you never joined, the link is shortened to hide its destination, and a 'fee to claim' is the scam itself.",
  },
  {
    id: "q4",
    text: "Reminder from the Registrar: Enrollment for 2nd semester opens Monday, Dec 7. Please bring your student ID to the cashier.",
    answer: "legit",
    why: "No link, no money request, no urgency. It simply tells you where to go in person — exactly how a real school notice reads.",
  },
  {
    id: "q5",
    text: "J&T Express: Your parcel is on hold. Pay ₱45 delivery fee at jt-express-pay.top to release it.",
    answer: "scam",
    why: "Couriers collect delivery fees in person or through the official app — never through a .top link in a text message.",
  },
  {
    id: "q6",
    text: "BDO will NEVER ask for your password or OTP. Do not share your OTP with anyone, even bank staff.",
    answer: "legit",
    why: "This message warns you NOT to share your OTP. Scammers want your OTP — this message protects it.",
  },
  {
    id: "q7",
    text: "URGENT HIRING! Earn ₱3,000/day working from home. No experience needed. Pay ₱500 registration fee to start. Message us on WhatsApp.",
    answer: "scam",
    why: "Three red flags at once: impossible pay, a fee to get hired, and recruitment through WhatsApp. Real employers pay you — they never charge you.",
  },
  {
    id: "q8",
    text: "Hi! This is Ana from class. Prof. Santos moved the quiz to Friday, 10am, Room 302. Please bring a calculator.",
    answer: "legit",
    why: "A normal class message: a named person, a specific room, no link, no money. Nothing to be suspicious about.",
  },
  {
    id: "q9",
    text: "SSS: Your loan application was approved for ₱50,000. Click sss-verify-online.info to confirm your bank details and receive the funds.",
    answer: "scam",
    why: "sss-verify-online.info is not the SSS website (sss.gov.ph). A link asking for bank details is a phishing page.",
  },
  {
    id: "q10",
    text: "Your order #4821 from Lazada has shipped. Track it in the Lazada app. Thank you for shopping with us!",
    answer: "legit",
    why: "It points you to the official app instead of a link, and asks for nothing. That is how a real shipping notice works.",
  },
];
