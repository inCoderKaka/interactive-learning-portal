// Numbers & estimation (session 11): latency numbers, powers of two, and quick capacity maths. Slider guesses on a
// log scale; within `tol` (as a ratio) counts as right, because estimates only need the right order of magnitude.
import { guess } from "@/lib/drills";
import type { Drill } from "@/lib/types";

const L = (q: string, answer: number, unit: string, tol: number, why: string, min = answer / 1000, max = answer * 1000): Drill =>
  guess(q, { min, max, answer, tol, unit, log: true }, why);

export const NUMBERS: Drill[] = [
  // latency numbers (orders of magnitude, commonly quoted; real hardware varies)
  L("How long does an L1 cache reference take?", 1, "ns", 1, "About 1 ns (half a nanosecond to a nanosecond): the fastest memory there is.", 0.01, 100),
  L("How long does a main-memory (RAM) reference take?", 100, "ns", 1, "About 100 ns: roughly 100× slower than L1 cache.", 1, 100000),
  L("How long does a round trip inside one data centre take?", 500, "µs", 1, "About 0.5 ms (500 µs).", 1, 100000),
  L("How long does a random read from an SSD take?", 100, "µs", 1.5, "Roughly 16–150 µs depending on the drive; about 100 µs is a fine estimate.", 1, 100000),
  L("How long does a disk seek on a spinning hard drive take?", 10, "ms", 1, "About 10 ms: why random disk I/O is slow.", 0.01, 10000),
  L("Round trip from California to the Netherlands and back?", 150, "ms", 0.6, "About 150 ms: the speed of light in fibre sets a floor.", 1, 10000),
  L("Reading 1 MB sequentially from memory takes about…", 10, "µs", 2, "Roughly 3–10 µs on modern machines (often quoted as ~10 µs).", 0.1, 10000),
  L("Reading 1 MB sequentially from an SSD takes about…", 1, "ms", 2, "About 0.2–1 ms; quoted as ~1 ms in classic tables.", 0.001, 1000),
  L("Compressing 1 KB with a fast compressor (Snappy) takes about…", 3, "µs", 2, "About 2–3 µs.", 0.01, 1000),
  // powers of two and sizes
  L("2¹⁰ is about…", 1000, "", 0.1, "1,024: a kilo (KiB).", 10, 100000),
  L("2²⁰ is about…", 1e6, "", 0.1, "1,048,576: a mega (MiB).", 1e3, 1e9),
  L("2³⁰ is about…", 1e9, "", 0.1, "About 1.07 billion: a giga (GiB).", 1e6, 1e12),
  L("2³² (the number of IPv4 addresses) is about…", 4.3e9, "", 0.15, "4,294,967,296 ≈ 4.3 billion.", 1e7, 1e12),
  L("2⁶⁴ is about…", 1.8e19, "", 0.5, "About 1.8 × 10¹⁹: why 64-bit ids practically never run out.", 1e12, 1e25),
  L("How many seconds in a day?", 86400, "s", 0.2, "86,400; round to ~10⁵ for quick maths.", 1000, 1e7),
  L("How many seconds in a month?", 2.6e6, "s", 0.2, "About 2.6 million (30 days × 86,400).", 1e4, 1e9),
  L("How many seconds in a year?", 3.15e7, "s", 0.2, "About 31.5 million (≈ π × 10⁷).", 1e5, 1e10),
  // QPS and capacity maths
  L("100 million requests a day is about how many per second on average?", 1157, "req/s", 0.3, "10⁸ / 86,400 ≈ 1,160 per second; peak is often 2–3× that.", 10, 100000),
  L("1 billion requests a day is about how many per second on average?", 11574, "req/s", 0.3, "10⁹ / 86,400 ≈ 11,600 per second.", 100, 1e7),
  L("500 million tweets a day at 300 bytes each: storage per day?", 150, "GB", 0.3, "5 × 10⁸ × 300 B = 1.5 × 10¹¹ B = 150 GB/day (text only).", 1, 100000),
  L("1 million users each uploading one 2 MB photo a day: storage per year?", 730, "TB", 0.3, "2 TB/day × 365 ≈ 730 TB/year (before replication).", 1, 1e6),
  L("A server handles 1,000 req/s; how many servers for 50,000 req/s at 50% target utilisation?", 100, "servers", 0.3, "50,000 / 1,000 = 50 at full load; at 50% utilisation, 100.", 1, 10000),
  L("How many 8 KB pages fit in 64 GB of RAM?", 8.4e6, "pages", 0.3, "64 × 2³⁰ / 8 × 2¹⁰ = 2²³ ≈ 8.4 million.", 1e3, 1e10),
  L("1 Gbit/s network: how long to send 1 GB?", 8, "s", 0.3, "1 GB = 8 Gbit; at 1 Gbit/s that's 8 seconds (ignoring overhead).", 0.01, 10000),
  L("A 10 Gbit/s link moves about how many megabytes per second?", 1250, "MB/s", 0.2, "10 / 8 = 1.25 GB/s = 1,250 MB/s.", 10, 100000),
  L("How many 64-bit integers fit in 1 GB?", 1.34e8, "", 0.4, "2³⁰ / 8 = 134 million.", 1e5, 1e11),
  L("A UUID is how many bytes?", 16, "B", 0.2, "128 bits = 16 bytes.", 1, 1000),
  L("How many base62 characters do you need for 3.5 trillion unique short URLs?", 7, "chars", 0.15, "62⁷ ≈ 3.5 × 10¹²: seven characters.", 1, 100),
  L("Daily active users 10 million, 20 messages each: messages per second on average?", 2315, "msg/s", 0.3, "2 × 10⁸ / 86,400 ≈ 2,300 per second.", 10, 1e6),
  L("A typical HTTP request header is about how large?", 800, "B", 1.5, "Hundreds of bytes to a few KB; ~500–800 B is a fair estimate.", 10, 100000),
  L("How many bytes does one ASCII character take in UTF-8?", 1, "B", 0.2, "1 byte; other scripts take 2–4.", 0.1, 100),
  L("A 1080p video stream needs roughly how many Mbit/s?", 5, "Mbit/s", 0.8, "About 3–8 Mbit/s depending on codec and content.", 0.1, 1000),
  L("Bytes in a 4-byte-per-pixel 1920 × 1080 frame?", 8.3e6, "B", 0.2, "1920 × 1080 × 4 ≈ 8.3 MB uncompressed.", 1e3, 1e10),
  L("Tokens in a 1,000-word English text, for an LLM tokenizer?", 1300, "tokens", 0.3, "Roughly 1.3 tokens per English word.", 10, 1e6),
  L("Parameters × 2 bytes: memory for a 70-billion-parameter model's weights in fp16?", 140, "GB", 0.2, "70 × 10⁹ × 2 B = 140 GB (before KV cache and activations).", 1, 100000),
];
