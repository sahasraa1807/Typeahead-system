/**
 * generate_dataset.js
 * Run: node generate_dataset.js
 * Output: backend/data/queries.csv  (100K+ rows)
 */

const fs   = require("fs");
const path = require("path");

// ─── Seed words ───────────────────────────────────────────────────────────────
const seeds = [
  // tech
  "javascript","python","react","nodejs","typescript","java","golang","rust","c++","c#",
  "docker","kubernetes","linux","git","sql","mongodb","redis","aws","azure","gcp",
  "graphql","rest api","machine learning","deep learning","tensorflow","pytorch","scikit-learn",
  "css","html","vue","angular","nextjs","express","fastapi","spring boot","django","flask",
  "microservices","devops","ci cd","github actions","terraform","nginx","postgresql","sqlite",
  "mysql","firebase","supabase","tailwind","webpack","vite","babel","eslint","prettier",
  "jest","selenium","cypress","playwright","flutter","react native","swift","kotlin","android",
  "ios","blockchain","web3","chatgpt","openai","langchain","llm","hugging face",
  "pandas","numpy","matplotlib","jupyter","linux commands","bash scripting","regex",
  "system design","data structures","algorithms","leetcode","oauth","jwt","ssl","kafka",
  "rabbitmq","elasticsearch","prometheus","grafana","raspberry pi","arduino","iot",
  // ecommerce / products
  "iphone","samsung","laptop","headphones","earbuds","smartwatch","tablet","gaming laptop",
  "keyboard","mouse","monitor","webcam","speaker","charger","power bank","hard drive","ssd",
  "nike shoes","adidas","puma","reebok","tshirt","jeans","dress","jacket","sneakers","hoodie",
  "backpack","wallet","sunglasses","watch","perfume","lipstick","moisturizer","face wash",
  "protein powder","yoga mat","dumbbells","running shoes","cycle","treadmill","gym bag",
  "refrigerator","washing machine","air conditioner","microwave","mixer","vacuum cleaner",
  "sofa","bed","mattress","table","chair","lamp","curtain","carpet","pillow","camera",
  // entertainment
  "netflix","prime video","hotstar","disney plus","spotify","youtube","instagram","tiktok",
  "cricket","ipl","fifa","world cup","nba","chess","minecraft","valorant","pubg","gta",
  "pokemon","naruto","one piece","attack on titan","demon slayer","marvel","dc","avengers",
  "taylor swift","drake","eminem","coldplay","bts","blackpink","ed sheeran","weeknd",
  "squid game","stranger things","breaking bad","game of thrones","peaky blinders",
  // health
  "diet plan","weight loss","keto diet","intermittent fasting","vegan diet",
  "yoga","meditation","home workout","gym exercises","cardio","strength training",
  "blood pressure","diabetes","thyroid","covid","fever","headache","back pain",
  "mental health","anxiety","depression","sleep tips","skin care","hair loss","acne",
  "pregnancy tips","baby care","nutrition","vitamins","supplements","omega 3",
  // food
  "chicken recipe","pasta recipe","pizza recipe","biryani recipe","salad recipe","cake recipe",
  "vegan recipe","healthy breakfast","quick dinner","meal prep","indian food","chinese food",
  "italian food","air fryer recipe","instant pot recipe","5 ingredient recipe",
  // travel
  "places to visit","budget travel","solo travel","family vacation","beach holiday",
  "mountain trek","national park","tourist spots","visa guide","flight booking","hotel",
  "goa","manali","kerala","rajasthan","ladakh","shimla","bali","dubai","singapore","japan",
  "europe trip","usa travel","road trip","cruise","camping","scuba diving","paragliding",
  // finance
  "stock market","how to invest","mutual funds","sip investment","index funds",
  "personal finance","budgeting tips","save money","retirement planning",
  "home loan","credit card","credit score","income tax","tax saving","itr filing","gst",
  "gold investment","real estate","fixed deposit","bitcoin","ethereum","crypto",
  // news / general
  "latest news","breaking news","weather today","election","economy","inflation",
  "science news","space news","nasa","isro","startup news","ipo","layoffs"
];

const prefixes = [
  "how to","what is","best","top 10","learn","free","online","advanced","beginner",
  "complete guide to","quick","compare","why use","when to use","introduction to",
  "tutorial on","course for","examples of","projects using","tips for"
];

const suffixes = [
  "tutorial","guide","course","examples","projects","interview questions",
  "cheat sheet","roadmap","certification","for beginners","in 2024","in 2025",
  "tips","tricks","alternatives","vs","review","price","download","install"
];

// ─── Build query set ──────────────────────────────────────────────────────────
const querySet = new Set();

// 1. plain seeds
seeds.forEach(s => querySet.add(s));

// 2. seed + suffix
for (const s of seeds)   for (const suf of suffixes) querySet.add(`${s} ${suf}`);

// 3. prefix + seed
for (const pre of prefixes) for (const s of seeds)  querySet.add(`${pre} ${s}`);

// 4. seed × seed pairs (this generates the bulk)
for (const a of seeds) {
  for (const b of seeds) {
    if (a !== b) querySet.add(`${a} ${b}`);
  }
}

// 5. number/year variants for top seeds
const topSeeds = seeds.slice(0, 60);
const variants = [
  "1","2","3","4","5","6","7","8","9","10","11","12","13","14","15",
  "pro","lite","plus","max","mini","ultra","2020","2021","2022","2023","2024","2025"
];
for (const s of topSeeds) for (const v of variants) querySet.add(`${s} ${v}`);

const queries = [...querySet].slice(0, 120000);

// ─── Zipf-like counts ─────────────────────────────────────────────────────────
const maxCount = 5_000_000;

function zipfCount(rank) {
  const base  = Math.round(maxCount / rank);
  const noise = Math.round(base * (Math.random() * 0.3 - 0.15));
  return Math.max(10, base + noise);
}

// ─── Write CSV ────────────────────────────────────────────────────────────────
const outputPath = path.join(__dirname, "backend", "data", "queries.csv");
const stream = fs.createWriteStream(outputPath);
stream.write("query,count\n");

queries.forEach((q, i) => {
  const count = zipfCount(i + 1);
  const safe  = q.includes(",") ? `"${q}"` : q;
  stream.write(`${safe},${count}\n`);
});

stream.end(() => {
  console.log(`✅ Generated ${queries.length.toLocaleString()} queries → ${outputPath}`);
  console.log(`   First: "${queries[0]}"  |  Last: "${queries[queries.length - 1]}"`);
});
