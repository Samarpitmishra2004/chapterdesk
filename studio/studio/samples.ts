import type { Guide } from "./lesson";
export type Sample = {
  id: string;
  title: string;
  track: string;
  topic: string;
  blurb: string;
  theme: string;
  guide: Guide;
};
export const samples: Sample[] = [
  {
    id: "time-value",
    title: "The time value of money",
    track: "CFA Level I",
    topic: "Quantitative Methods",
    theme: "amber",
    blurb: "Bring future cash flows back to today.",
    guide: {
      overview:
        "Would you take ₹10,000 today or ₹12,100 in two years? At an effective annual rate of 10%, the two cash flows have the same value today.",
      concepts: [
        {
          title: "Put cash flows on the same date",
          explanation:
            "Compare payments by moving them to a common point on a timeline. Compounding moves money forward. Discounting takes a future payment back to its equivalent value today.",
          focus: "Draw the timeline before entering numbers.",
          source: "Original lesson · timing",
        },
        {
          title: "Match the rate and the period",
          explanation:
            "If you count half-years, use an effective half-year rate. Two half-year growth factors must multiply to the full-year growth factor.",
          focus: "Convert effective rates by compounding.",
          source: "Original lesson · rates",
        },
      ],
      formulas: [
        "PV = FV / (1 + r)ⁿ. FV and PV are in the same currency. Use the effective rate r per period and n matching periods.",
        "Half-year rate = (1 + annual effective rate)½ − 1.",
      ],
      examples: [
        {
          problem:
            "Find today’s equivalent of ₹12,100 in two years at 10% annually.",
          solution:
            "Divide ₹12,100 by 1.10² to get ₹10,000. Check it forward: ₹10,000 grows to ₹11,000 and then ₹12,100.",
        },
      ],
      questions: [
        {
          question:
            "What is ₹5,512.50 in two years worth today at 5% per year?",
          choices: ["₹5,000", "₹5,250", "₹5,512.50"],
          answer: 0,
          reasoning: "₹5,512.50 / 1.05² = ₹5,000.",
        },
        {
          question:
            "Which effective half-year rate matches a 21% effective annual rate?",
          choices: ["10.5%", "10%", "21%"],
          answer: 1,
          reasoning: "1.10 × 1.10 = 1.21.",
        },
        {
          question:
            "For a fixed positive future payment, increasing the discount rate makes PV…",
          choices: ["larger", "unchanged", "smaller"],
          answer: 2,
          reasoning: "The discount factor denominator grows.",
        },
      ],
      recall: [
        "Draw a two-year timeline.",
        "Explain why the discount rate and period count must match.",
      ],
    },
  },
  {
    id: "expected-loss",
    title: "Expected credit loss",
    track: "FRM Part I",
    topic: "Credit risk",
    theme: "sage",
    blurb: "Connect default risk to a rupee loss.",
    guide: {
      overview:
        "A lender needs an estimate of average credit losses across many similar exposures. In a simple one-period model, combine the chance of default with the amount at risk and the fraction lost.",
      concepts: [
        {
          title: "Separate frequency and severity",
          explanation:
            "Probability of default (PD) measures the chance of default over the chosen horizon. Loss given default (LGD) measures the fraction lost if default occurs. Exposure at default (EAD) measures the amount outstanding.",
          focus:
            "Identify whether a percentage describes default, loss or recovery.",
          source: "Original lesson · expected loss",
        },
      ],
      formulas: [
        "EL = PD × LGD × EAD in the simple one-period model with fixed EAD and LGD. Use decimals for PD and LGD.",
      ],
      examples: [
        {
          problem:
            "A ₹1,000,000 exposure has 2% annual PD and 40% LGD. Estimate one-year expected loss.",
          solution: "0.02 × 0.40 × ₹1,000,000 = ₹8,000.",
        },
      ],
      questions: [
        {
          question:
            "If recovery is 70%, what is LGD under a simple undiscounted recovery assumption?",
          choices: ["30%", "70%", "100%"],
          answer: 0,
          reasoning: "The unrecovered fraction is 1 − 0.70.",
        },
        {
          question: "If PD doubles while EAD and LGD stay fixed, EL…",
          choices: ["halves", "doubles", "stays fixed"],
          answer: 1,
          reasoning: "EL is proportional to PD in this model.",
        },
        {
          question: "Which measure is expressed in currency?",
          choices: ["PD", "LGD", "EAD"],
          answer: 2,
          reasoning: "EAD is the outstanding amount.",
        },
      ],
      recall: [
        "Explain why expected loss rarely equals the realised loss on one loan.",
        "Identify the horizon for each input.",
      ],
    },
  },
];
