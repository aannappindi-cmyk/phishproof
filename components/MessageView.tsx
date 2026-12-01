"use client";

import { useState } from "react";
import type { PublicScenario, Scenario } from "@/lib/ai";
import { flagOrder, isFlagKey } from "@/lib/flags";

type Review = { scenario: Scenario; marked: string[] };

function colorFor(name: string): string {
  const palette = ["#2f5d8a", "#5b6b2f", "#7a3b5c", "#2f6f6a", "#8a5a2b", "#4a4f8a", "#6b4a2f"];
  let h = 0;
  for (const ch of name) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return palette[h % palette.length];
}

function initials(name: string): string {
  const words = name.replace(/[^A-Za-z ]/g, " ").trim().split(/\s+/).filter(Boolean);
  if (!words.length) return "?";
  return (words[0][0] + (words[1]?.[0] ?? "")).toUpperCase();
}

export default function MessageView({
  message,
  marked = [],
  onToggle,
  review,
  recipient = "You",
  school = "",
}: {
  message: PublicScenario;
  marked?: string[];
  onToggle?: (key: string) => void;
  review?: Review;
  recipient?: string;
  school?: string;
}) {
  const [hoverUrl, setHoverUrl] = useState("");
  const flags = review ? flagOrder(review.scenario) : [];
  const markedSet = new Set(review ? review.marked : marked);

  function cls(key: string, link: boolean): string {
    const base = ["seg"];
    if (link) base.push("link");
    if (review) {
      const flag = isFlagKey(review.scenario, key);
      if (flag && markedSet.has(key)) base.push("hit");
      else if (flag) base.push("miss");
      else if (markedSet.has(key)) base.push("false");
    } else if (markedSet.has(key)) {
      base.push("marked");
    }
    return base.join(" ");
  }

  function seg(key: string, children: React.ReactNode, linkUrl = "") {
    const n = flags.indexOf(key);
    return (
      <span
        key={key}
        className={cls(key, Boolean(linkUrl))}
        data-n={n >= 0 ? n + 1 : undefined}
        role={review ? undefined : "button"}
        tabIndex={review ? undefined : 0}
        aria-pressed={review ? undefined : markedSet.has(key)}
        onClick={() => {
          if (linkUrl) setHoverUrl(linkUrl);
          if (!review) onToggle?.(key);
        }}
        onKeyDown={(e) => {
          if (!review && (e.key === "Enter" || e.key === " ")) {
            e.preventDefault();
            onToggle?.(key);
          }
        }}
        onMouseEnter={() => linkUrl && setHoverUrl(linkUrl)}
        onMouseLeave={() => linkUrl && setHoverUrl("")}
      >
        {children}
      </span>
    );
  }

  const body = message.body.map((b, i) => seg(`b${i}`, b.text, b.link_url));
  const status = hoverUrl ? <div className="statusbar" aria-live="polite">{hoverUrl}</div> : null;

  if (message.channel === "text") {
    const title = message.sender.name || message.sender.address;
    return (
      <div className={`phone-wrap ${review ? "review" : ""}`}>
        <div className="phone">
          <div className="phone-status">
            <span>9:41</span>
            <span>5G ▮▮▮</span>
          </div>
          <div className="phone-head">
            <div className="avatar">{message.sender.name ? initials(message.sender.name) : "#"}</div>
            {seg(
              "sender",
              <span className="num">
                {title}
                {message.sender.name && message.sender.address ? (
                  <>
                    <br />
                    <span style={{ color: "#8e8e93" }}>{message.sender.address}</span>
                  </>
                ) : null}
              </span>
            )}
          </div>
          <div className="phone-thread">
            <div className="phone-meta">Text Message · Today 9:38 AM</div>
            <div className="bubble">{body}</div>
            {!message.sender.name && <div className="phone-unknown">This sender is not in your contacts.</div>}
          </div>
          {status}
          <div className="phone-input">Text Message</div>
        </div>
      </div>
    );
  }

  const decoys = [
    { from: school ? `${school} Library` : "University Library", subj: "Your requested item is ready for pickup", when: "Yesterday" },
    { from: "Campus Recreation", subj: "Intramural registration closes Friday", when: "Mon" },
    { from: "Calendar", subj: "Your agenda for this week", when: "Sun" },
  ];

  return (
    <div className={`mail ${review ? "review" : ""}`}>
      <div className="mail-top">
        <div className="mail-app">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#34495e" strokeWidth="1.8" aria-hidden="true">
            <path d="M3 5h18v14H3zM3 6l9 7 9-7" />
          </svg>
          {school ? `${school} Mail` : "Mail"}
        </div>
        <div className="mail-search">Search mail</div>
        <div className="mail-me">{initials(recipient)}</div>
      </div>
      <div className="mail-cols">
        <div className="mail-folders" aria-hidden="true">
          <div className="on"><span>Inbox</span><span>1</span></div>
          <div>Starred</div>
          <div>Sent</div>
          <div>Drafts</div>
          <div>Junk</div>
          <div>Archive</div>
        </div>
        <div className="mail-list" aria-hidden="true">
          <div className="mail-item sel unread">
            <div className="mi-top">
              <span className="mi-from">{message.sender.name || message.sender.address}</span>
              <span>9:41 AM</span>
            </div>
            <div className="mi-subj">{message.subject}</div>
          </div>
          {decoys.map((d) => (
            <div className="mail-item" key={d.subj}>
              <div className="mi-top">
                <span className="mi-from">{d.from}</span>
                <span>{d.when}</span>
              </div>
              <div className="mi-subj">{d.subj}</div>
            </div>
          ))}
        </div>
        <div className="mail-read">
          <div className="mail-tools" aria-hidden="true">
            <span>Reply</span>
            <span>Forward</span>
            <span>Archive</span>
          </div>
          {message.subject && <h2 className="mail-subject">{seg("subject", message.subject)}</h2>}
          <div className="mail-from">
            <div className="avatar" style={{ background: colorFor(message.sender.name || message.sender.address) }}>
              {initials(message.sender.name || message.sender.address)}
            </div>
            <div>
              {seg(
                "sender",
                <>
                  {message.sender.name ? (
                    <>
                      <strong className="who">{message.sender.name}</strong>{" "}
                      <span className="addr">&lt;{message.sender.address}&gt;</span>
                    </>
                  ) : (
                    <strong className="who">{message.sender.address}</strong>
                  )}
                </>
              )}
              <div className="addr">to {recipient}</div>
            </div>
            <div className="when">Today, 9:41 AM</div>
          </div>
          <div className="mail-body">{body}</div>
        </div>
      </div>
      {status}
    </div>
  );
}
