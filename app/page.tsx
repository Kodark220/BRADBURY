"use client";

import { useMemo, useRef, useState } from "react";
import { toPng } from "html-to-image";

const MODES = [
  "Explore Bradbury",
  "Break Things (Testnet)",
  "Learn the Tech",
  "Enjoy the Ride 😄"
] as const;
const CARD_IMAGE_CANDIDATES = ["/card.png", "/card.png2.png", "/card.png.png"];

function toSlug(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

export default function Home() {
  const cardRef = useRef<HTMLDivElement>(null);
  const [handle, setHandle] = useState("");
  const [mode, setMode] = useState("");
  const [cardImageIndex, setCardImageIndex] = useState(0);
  const [isDownloading, setIsDownloading] = useState(false);
  const [error, setError] = useState("");

  const cleanHandle = useMemo(() => {
    return handle.replace(/^@+/, "").trim();
  }, [handle]);
  const cardImagePath =
    CARD_IMAGE_CANDIDATES[cardImageIndex] ?? CARD_IMAGE_CANDIDATES[0];

  const resolvedHandle = cleanHandle ? `@${cleanHandle}` : "";
  const resolvedMode = mode || "";

  async function downloadCard() {
    if (!cardRef.current) {
      return;
    }

    setIsDownloading(true);
    setError("");

    try {
      const dataUrl = await toPng(cardRef.current, {
        cacheBust: true,
        pixelRatio: 2
      });

      const downloadAnchor = document.createElement("a");
      const slugBase = toSlug(cleanHandle || "mindbender-card");

      downloadAnchor.download = `${slugBase}.png`;
      downloadAnchor.href = dataUrl;
      downloadAnchor.click();
    } catch {
      setError("Could not render card image. Refresh and try again.");
    } finally {
      setIsDownloading(false);
    }
  }

  function shareOnX() {
    const shareText =
      "Bradbury Testnet is live. I generated my Mindbender card on GenLayer.";
    const intent = new URL("https://twitter.com/intent/tweet");

    intent.searchParams.set("text", shareText);
    intent.searchParams.set("url", window.location.href);
    window.open(intent.toString(), "_blank", "noopener,noreferrer");
  }

  function handleCardImageError() {
    setCardImageIndex((currentIndex) => {
      if (currentIndex >= CARD_IMAGE_CANDIDATES.length - 1) {
        return currentIndex;
      }

      return currentIndex + 1;
    });
  }

  return (
    <main className="page">
      <section className="panel">
        <p className="eyebrow">Welcome to the Bradbury Era</p>
        <p className="panel-copy">
          Create your Mindbender card, choose what you&apos;re here to explore,
          and share it with the GenLayer community.
        </p>
        <div className="field-group">
          <label htmlFor="handle">X Handle</label>
          <input
            id="handle"
            value={handle}
            maxLength={28}
            placeholder="@yourhandle"
            onChange={(event) => setHandle(event.target.value)}
          />
        </div>

        <div className="field-group">
          <label htmlFor="mode">I&apos;m here to:</label>
          <select
            id="mode"
            value={mode}
            onChange={(event) => setMode(event.target.value)}
          >
            <option value="">Select mode</option>
            {MODES.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        </div>

        <div className="button-row">
          <button
            type="button"
            className="primary"
            disabled={isDownloading}
            onClick={downloadCard}
          >
            {isDownloading ? "Rendering..." : "Download Card"}
          </button>
          <button type="button" className="secondary" onClick={shareOnX}>
            Share on X
          </button>
        </div>

        {error && <p className="error-text">{error}</p>}
      </section>

      <section className="preview-wrap" aria-live="polite">
        <div className="card-preview" ref={cardRef}>
          <img
            className="card-base"
            src={cardImagePath}
            alt="Mindbender card"
            draggable={false}
            onError={handleCardImageError}
          />
          {resolvedHandle && <p className="card-text handle">{resolvedHandle}</p>}
          {resolvedMode && <p className="card-text mode">{resolvedMode}</p>}
        </div>
      </section>
    </main>
  );
}
