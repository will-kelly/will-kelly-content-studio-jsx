// ─────────────────────────────────────────────────────────────────────────
//  Voice config
//
//  The voice lives here: who is writing, the style rules, the banned
//  phrases, the AI tells, the channels, and the audiences. The server
//  builds every prompt from this file and the browser runs every gate
//  check from it, so the prompt and the checks can't drift apart.
//
//  To fork this for your own voice, edit this file and nothing else.
//  See docs/CUSTOMIZING.md.
// ─────────────────────────────────────────────────────────────────────────

export const PROFILE = {
  name: "Will Kelly",
  initials: "WK",
  title: "Technical content strategist focused on AI enablement",
  location: "Northern Virginia",
  beat: "Content operations, documentation debt, AI readiness, and Claude-powered content pipelines for enterprise and federal IT",
  reader: "CIO, CTO, and CISO readers, plus the practitioners who do the work",
  links: [
    { label: "GitHub", url: "https://github.com/will-kelly" },
    { label: "Substack", url: "https://willkelly.substack.com" },
    { label: "Medium", url: "https://willkelly.medium.com" },
  ],
};

// What the voice does. These go into every prompt, word for word.
export const VOICE_TRAITS = [
  "Diagnostic first. Name the structural cause, not the symptom.",
  "Pattern recognition forward. Connect what one team sees to what's happening across the industry.",
  "Anti-vendor-theater. Call out hype and performative adoption in plain terms.",
  "Make the call. Take a position instead of hedging it.",
  "One concrete detail beats three superlatives.",
  "Conversational. Write the way a person talks, with contractions.",
];

// Sentence-level rules. Also injected into every prompt.
export const STYLE_RULES = [
  "Active voice in every sentence.",
  "Short paragraphs: three or four sentences at most.",
  "Vary sentence length. Keep the key points short.",
  "Sentence case for titles and every heading.",
  "Oxford comma in lists.",
  "Use em dashes sparingly, never as a rhythm device.",
  "No exclamation points.",
  "No rhetorical questions as openers.",
  "No \"not just X, but Y\" constructions.",
  "No three-item lists used by reflex.",
  "If a sentence could appear in any enterprise tech article, cut it.",
];

// Banned words and phrases. `re` is a case-insensitive regular expression
// source, so one entry catches every inflection.
export const FORBIDDEN = [
  { term: "leverage (verb)", re: "\\bleverag(?:e|es|ed|ing)\\b" },
  { term: "utilize", re: "\\butili[sz](?:e|es|ed|ing|ation)\\b" },
  { term: "robust", re: "\\brobust(?:ly|ness)?\\b" },
  { term: "seamless", re: "\\bseamless(?:ly)?\\b" },
  { term: "powerful", re: "\\bpowerful(?:ly)?\\b" },
  { term: "comprehensive", re: "\\bcomprehensive(?:ly)?\\b" },
  { term: "holistic", re: "\\bholistic(?:ally)?\\b" },
  { term: "cutting-edge", re: "\\bcutting[- ]edge\\b" },
  { term: "game-changing", re: "\\bgame[- ]chang(?:ing|er|ers)\\b" },
  { term: "streamline", re: "\\bstreamlin(?:e|es|ed|ing)\\b" },
  { term: "empower", re: "\\bempower(?:s|ed|ing|ment)?\\b" },
  { term: "unlock", re: "\\bunlock(?:s|ed|ing)?\\b" },
  { term: "delve", re: "\\bdelv(?:e|es|ed|ing)\\b" },
  { term: "deep dive", re: "\\bdeep[- ]dives?\\b" },
  { term: "in today's rapidly evolving landscape", re: "\\bin today[’']s (?:rapidly|fast|ever)[- ]?\\w* ?(?:evolving|changing|moving)\\b" },
  { term: "it's worth noting", re: "\\bit(?:[’']s| is) worth (?:noting|mentioning)\\b" },
  { term: "at the end of the day", re: "\\bat the end of the day\\b" },
  { term: "moving forward", re: "\\b(?:moving|going) forward\\b" },
];

// Patterns that mark prose as machine-written. Checked in the browser
// after every draft, and named in the prompt so the model avoids them.
export const AI_TELLS = [
  { term: "\"it's important to note\"", re: "\\bit(?:[’']s| is) important to (?:note|remember|understand)\\b" },
  { term: "summary transition (in conclusion, to summarize)", re: "(?:^|\\n)\\s*(?:in conclusion|to summarize|in summary|to sum up)\\b" },
  { term: "\"at its core\"", re: "\\bat (?:its|their) core\\b" },
  { term: "\"when it comes to\"", re: "\\bwhen it comes to\\b" },
  { term: "\"plays a crucial role\"", re: "\\bplays? an? (?:crucial|vital|key|pivotal|critical) role\\b" },
  { term: "\"no one-size-fits-all\"", re: "\\bone[- ]size[- ]fits[- ]all\\b" },
  { term: "\"a testament to\"", re: "\\ba testament to\\b" },
  { term: "\"navigate the landscape\"", re: "\\bnavigat(?:e|es|ing) (?:the|this|today[’']s)\\b[^.\\n]{0,40}\\blandscape\\b" },
  { term: "\"let's dive in\"", re: "\\b(?:let[’']s )?dive (?:in|into)\\b" },
  { term: "\"in this article, we will\"", re: "\\bin this (?:article|post|piece|guide),? (?:we|i)(?:[’']ll| will)\\b" },
  { term: "\"whether you're a\"", re: "\\bwhether you[’']re an?\\b" },
  { term: "\"not just X, but Y\"", re: "\\bnot (?:just|only|merely)\\b[^.?!\\n]{0,90}\\bbut\\b" },
  { term: "contrast frame (\"isn't X. It's Y.\")", re: "\\b(?:isn[’']t|is not|aren[’']t|wasn[’']t)\\b[^.?!\\n]{0,60}[.;]\\s+(?:it|they|that)(?:[’']s|[’']re| is| are)\\b" },
];

// Hedges that weaken a claim. Flagged as warnings.
export const HEDGES = [
  { term: "\"it could be argued\"", re: "\\bit (?:could|can|might) be argued\\b" },
  { term: "\"some might say\"", re: "\\bsome (?:might|may|would) (?:say|argue)\\b" },
  { term: "\"arguably\"", re: "\\barguably\\b" },
  { term: "\"may potentially\"", re: "\\b(?:may|might|could) potentially\\b" },
  { term: "\"to some extent\"", re: "\\bto some (?:extent|degree)\\b" },
];

// Channels. `words` is the target range the gate checks against.
// `guide` is the structure the prompt asks for. `plainText` means the
// platform shows markdown as literal characters.
export const CHANNELS = [
  {
    id: "substack",
    label: "Substack post",
    words: [600, 1500],
    guide:
      "Editorial. Open with the sharpest version of the claim. Then the diagnosis: the structural cause, with specific examples. Then the pattern across organizations. Then what it means for the reader, who should recognize their own shop in it. Close on a line that lands, not a recap.",
  },
  {
    id: "linkedin",
    label: "LinkedIn post",
    words: [120, 280],
    plainText: true,
    noFirstPersonOpener: true,
    guide:
      "Plain text only, no markdown. Don't open with \"I\". Hook: a specific observation or a claim that cuts against the default view. Body: three to five short paragraphs, one idea each, with white space between them. Close by reframing the point. No closing question, no summary, no hashtags unless asked.",
  },
  {
    id: "medium",
    label: "Medium article",
    words: [700, 1600],
    guide:
      "Structured for a reader who arrives from search. Open with the problem and the stakes. Use sentence-case subheadings that tell the reader what to do or what you found. Every technical point gets a business translation: cost, risk, speed, or compliance. Close with a concrete next step.",
  },
  {
    id: "newstack",
    label: "The New Stack article",
    words: [800, 1400],
    guide:
      "Practitioner audience: developers, platform engineers, and the people who run cloud-native and AI systems. Open with the tension, not a definition. Be specific about tools, architectures, and failure modes. Sentence-case subheadings. No vendor cheerleading. Name the implementation friction. Close with what a team should do next.",
  },
  {
    id: "whitepaper",
    label: "White paper",
    words: [1800, 4000],
    maxTokens: 6000,
    guide:
      "Executive-readable. Sections: executive summary that stands alone, problem diagnosis at the structural level, the approach (not a product), evidence, cost of doing nothing, and recommendations with owners and sequence. Label every outcome claim Proven, Modeled, or Estimated. Don't end on a pitch.",
  },
  {
    id: "brief",
    label: "Tech brief",
    words: [400, 700],
    guide:
      "Decision support for an executive. Problem, named directly. What it is, without unexplained jargon. Why now: a specific forcing function. What to do: two to four concrete actions with owners. Bottom line: one or two sentences, unhedged. No numbered tutorial steps.",
  },
  {
    id: "onepager",
    label: "Marketing one-pager",
    words: [150, 320],
    guide:
      "One job, decided before writing. Headline names the outcome or the problem, never the product. Then the problem in two to four sentences, the solution, two to four proof points, and one call to action. Turn every capability into the outcome it produces. No superlatives without proof.",
  },
];

// Audiences. `register` is the instruction the prompt carries.
export const AUDIENCES = [
  {
    id: "exec",
    label: "CIO / CTO / CISO",
    register:
      "Technology executives. Frame in risk, cost, headcount, and quarters. They've sat through the vendor pitch already, so skip it.",
  },
  {
    id: "practitioner",
    label: "Senior practitioner",
    register:
      "Peers who do the work: architects, platform leads, content and docs leads. Assume domain knowledge. Be specific about how things fail in practice.",
  },
  {
    id: "federal",
    label: "Federal IT / B2G",
    register:
      "Federal IT leaders, program managers, and the contractors who serve them. Respect acquisition and compliance realities. Plain language, no commercial hype.",
  },
  {
    id: "gtm",
    label: "GTM and marketing leaders",
    register:
      "Product marketing, content, and enablement leaders at B2B tech companies. They care about pipeline, sales readiness, and whether the content gets used.",
  },
];

// Shown on the Voice tab and in an empty output panel. Not sent to the model.
export const PRINCIPLES = [
  "Every piece has one argument. Find it before drafting.",
  "Claims come before prose. If a claim needs a source, it gets a visible flag until it has one.",
  "A gate is a check that can fail. A guideline is a wish.",
  "The reader has sat through the pitch. Start after it.",
  "If a competitor could publish the same sentence, cut it.",
];
