const MAX_BYTES = 480;
const encoder = new TextEncoder();

function splitText(text: string): string[] {
  const chunks: string[] = [];
  let current = "";

  for (const word of text.trim().split(/\s+/)) {
    const candidate = current
      ? current + " " + word
      : word;

    if (encoder.encode(candidate).length <= MAX_BYTES) {
      current = candidate;
    } else {
      if (current) chunks.push(current);
      current = word;

      if (encoder.encode(current).length > MAX_BYTES) {
        throw new Error("A text segment is too long.");
      }
    }
  }

  if (current) chunks.push(current);

  return chunks;
}

async function translateChunk(
  source: string
): Promise<string> {

  const params = new URLSearchParams({
    q: source,
    langpair: "bn|en",
  });

  const response = await fetch(
    "https://api.mymemory.translated.net/get?" +
      params.toString(),
    {
      signal: AbortSignal.timeout(20000),
      cache: "no-store",
    }
  );

  if (!response.ok) {
    throw new Error(
      "Translation service unavailable."
    );
  }

  const result = await response.json();

  if (
    Number(result.responseStatus) !== 200 ||
    result.quotaFinished
  ) {
    throw new Error(
      "Free translation limit reached or service unavailable."
    );
  }

  const translated =
    result.responseData?.translatedText;

  if (
    typeof translated !== "string" ||
    !translated.trim()
  ) {
    throw new Error("Translation not available.");
  }

  if (
    /MYMEMORY WARNING|USAGE LIMIT|QUERY LENGTH/i.test(
      translated
    )
  ) {
    throw new Error("Free API limit reached.");
  }

  const decoder = document.createElement("textarea");
  decoder.innerHTML = translated;

  return decoder.value.trim();
}

export async function translateToEnglish(
  text: string,
  onProgress?: (percent: number) => void
): Promise<string> {

  if (!text.trim()) return "";

  const paragraphs = text
    .trim()
    .split(/\n+/)
    .filter(p => p.trim());

  const groups = paragraphs.map(splitText);

  const total = groups.reduce(
    (sum, group) => sum + group.length,
    0
  );

  let completed = 0;
  const output: string[] = [];

  for (const group of groups) {
    const translatedParts: string[] = [];

    for (const chunk of group) {
      const translated = await translateChunk(chunk);

      translatedParts.push(translated);
      completed++;

      onProgress?.(
        Math.round((completed / total) * 100)
      );

      if (completed < total) {
        await new Promise(resolve =>
          setTimeout(resolve, 500)
        );
      }
    }

    output.push(translatedParts.join(" "));
  }

  return output.join("\n\n");
}
