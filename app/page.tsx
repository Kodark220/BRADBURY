"use client";
/* eslint-disable @next/next/no-img-element */

import { useMemo, useRef, useState } from "react";

const MODES = [
  "Explore Bradbury",
  "Break Things (Testnet)",
  "Learn the Tech",
  "Enjoy the Ride 😄"
] as const;
const CARD_IMAGE_CANDIDATES = ["/card.png", "/card.png2.png", "/card.png.png"];
const CANVAS_FONT_STACK = '"Space Grotesk", "Segoe UI Emoji", sans-serif';
const CARD_CORNER_RADIUS_RATIO = 0.032;
const HANDLE_LAYOUT = {
  top: 0.5815,
  left: 0.326,
  width: 0.378,
  fontRatio: 0.033,
  minFontSize: 36
} as const;
const MODE_LAYOUT = {
  top: 0.717,
  left: 0.35,
  width: 0.46,
  fontRatio: 0.028,
  minFontSize: 30
} as const;

function toSlug(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

function loadCardImage(src: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();

    image.decoding = "async";
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("Card template could not be loaded."));
    image.src = src;
  });
}

function canvasToBlob(canvas: HTMLCanvasElement) {
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (!blob) {
        reject(new Error("Card image could not be created."));
        return;
      }

      resolve(blob);
    }, "image/png");
  });
}

function fitFontSize(
  context: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  preferredSize: number,
  minSize: number
) {
  let fontSize = preferredSize;

  while (fontSize > minSize) {
    context.font = `700 ${fontSize}px ${CANVAS_FONT_STACK}`;

    if (context.measureText(text).width <= maxWidth) {
      return fontSize;
    }

    fontSize -= 2;
  }

  return minSize;
}

function addRoundedRectPath(
  context: CanvasRenderingContext2D,
  width: number,
  height: number,
  radius: number
) {
  const boundedRadius = Math.min(radius, width / 2, height / 2);

  context.beginPath();
  context.moveTo(boundedRadius, 0);
  context.lineTo(width - boundedRadius, 0);
  context.quadraticCurveTo(width, 0, width, boundedRadius);
  context.lineTo(width, height - boundedRadius);
  context.quadraticCurveTo(width, height, width - boundedRadius, height);
  context.lineTo(boundedRadius, height);
  context.quadraticCurveTo(0, height, 0, height - boundedRadius);
  context.lineTo(0, boundedRadius);
  context.quadraticCurveTo(0, 0, boundedRadius, 0);
  context.closePath();
}

function triggerDownload(blob: Blob, fileName: string) {
  const objectUrl = URL.createObjectURL(blob);
  const anchor = document.createElement("a");

  anchor.href = objectUrl;
  anchor.download = fileName;
  anchor.click();

  window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
}

export default function Home() {
  const cardImageRef = useRef<HTMLImageElement>(null);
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
    setIsDownloading(true);
    setError("");

    try {
      if ("fonts" in document) {
        await document.fonts.ready;
      }

      const previewImage = cardImageRef.current;
      const baseImage =
        previewImage && previewImage.complete && previewImage.naturalWidth > 0
          ? previewImage
          : await loadCardImage(cardImagePath);

      try {
        await baseImage.decode();
      } catch {
        // Browsers may reject decode for already-decoded images; drawing can continue.
      }

      const width = baseImage.naturalWidth || baseImage.width;
      const height = baseImage.naturalHeight || baseImage.height;
      const canvas = document.createElement("canvas");
      const context = canvas.getContext("2d");

      if (!context || !width || !height) {
        throw new Error("Card image could not be prepared.");
      }

      canvas.width = width;
      canvas.height = height;
      context.save();
      addRoundedRectPath(
        context,
        width,
        height,
        Math.round(width * CARD_CORNER_RADIUS_RATIO)
      );
      context.clip();
      context.drawImage(baseImage, 0, 0, width, height);

      if (resolvedHandle) {
        const preferredSize = Math.round(width * HANDLE_LAYOUT.fontRatio);
        const maxWidth = width * HANDLE_LAYOUT.width;
        const fontSize = fitFontSize(
          context,
          resolvedHandle,
          maxWidth,
          preferredSize,
          HANDLE_LAYOUT.minFontSize
        );

        context.font = `700 ${fontSize}px ${CANVAS_FONT_STACK}`;
        context.fillStyle = "#1d1432";
        context.textAlign = "center";
        context.textBaseline = "top";
        context.fillText(
          resolvedHandle,
          width * (HANDLE_LAYOUT.left + HANDLE_LAYOUT.width / 2),
          height * HANDLE_LAYOUT.top,
          maxWidth
        );
      }

      if (resolvedMode) {
        const preferredSize = Math.round(width * MODE_LAYOUT.fontRatio);
        const maxWidth = width * MODE_LAYOUT.width;
        const fontSize = fitFontSize(
          context,
          resolvedMode,
          maxWidth,
          preferredSize,
          MODE_LAYOUT.minFontSize
        );

        context.font = `700 ${fontSize}px ${CANVAS_FONT_STACK}`;
        context.fillStyle = "#ffd86f";
        context.textAlign = "left";
        context.textBaseline = "top";
        context.shadowColor = "rgba(10, 5, 17, 0.85)";
        context.shadowBlur = 12;
        context.fillText(
          resolvedMode,
          width * MODE_LAYOUT.left,
          height * MODE_LAYOUT.top,
          maxWidth
        );
        context.shadowColor = "transparent";
        context.shadowBlur = 0;
      }
      context.restore();

      const blob = await canvasToBlob(canvas);
      const slugBase = toSlug(cleanHandle || "mindbender-card");

      triggerDownload(blob, `${slugBase}.png`);
    } catch {
      setError("Could not generate the card image. Refresh and try again.");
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
    if (cardImageIndex >= CARD_IMAGE_CANDIDATES.length - 1) {
      setError("Card template could not be loaded.");
      return;
    }

    setCardImageIndex(cardImageIndex + 1);
  }

  function handleCardImageLoad() {
    setError("");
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
            {isDownloading ? "Preparing..." : "Download Card"}
          </button>
          <button type="button" className="secondary" onClick={shareOnX}>
            Share on X
          </button>
        </div>

        {error && <p className="error-text">{error}</p>}
      </section>

      <section className="preview-wrap" aria-live="polite">
        <div className="card-preview">
          <img
            ref={cardImageRef}
            className="card-base"
            src={cardImagePath}
            alt="Mindbender card"
            draggable={false}
            decoding="async"
            fetchPriority="high"
            onLoad={handleCardImageLoad}
            onError={handleCardImageError}
          />
          {resolvedHandle && <p className="card-text handle">{resolvedHandle}</p>}
          {resolvedMode && <p className="card-text mode">{resolvedMode}</p>}
        </div>
      </section>
    </main>
  );
}
