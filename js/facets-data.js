/* ==========================================================================
   Change Through Pain — Canonical 6-Facet Coaching Framework Data
   Shared between the Landing Page preview and the 6-Facet Life Compass App
   ========================================================================== */

(function (global) {
  "use strict";

  const FACETS = [
    {
      id: "mental",
      name: "Mental",
      short: "Mental",
      angleDeg: -90,
      sampleScore: 6,
      tagline: "Clarity, focus, and the voice inside your head",
      question: "Where are you drifting, numbing out, or letting negative self-talk run the room?",
      practice: "Start the first 20 minutes of your day without your phone. Name one clear priority before the noise hits.",
      templates: [
        { title: "First 20 minutes phone-free + morning prep", mode: "replace", targetDays: 5 },
        { title: "Read 15 minutes from a growth book before bed", mode: "rebuild", targetDays: 4 },
        { title: "Catch and rewrite one recurring negative script", mode: "release", targetDays: 5 }
      ],
      episode: {
        num: "#99",
        title: "How To Prepare Yourself For The Day",
        url: "https://open.spotify.com/episode/1kmz74uD2Bctqb6EJAGBbI"
      }
    },
    {
      id: "emotional",
      name: "Emotional",
      short: "Emotional",
      angleDeg: -30,
      sampleScore: 5,
      tagline: "Honesty, regulation, and not carrying it alone",
      question: "What truth are you swallowing or carrying alone instead of facing cleanly?",
      practice: "Pause for 3 minutes of steady breathing before reacting. Speak the truth with love instead of silence or anger.",
      templates: [
        { title: "5-minute breathwork reset when stress spikes", mode: "replace", targetDays: 5 },
        { title: "Write a 3-line honest check-in every evening", mode: "rebuild", targetDays: 5 },
        { title: "Have one honest conversation I have been avoiding", mode: "release", targetDays: 1 }
      ],
      episode: {
        num: "#88",
        title: "I'm Sober...Now What!? (Release, Rebuild, Replace, Renew)",
        url: "https://open.spotify.com/show/55URIpdKs3Y8hlou3Uwf3y"
      }
    },
    {
      id: "physical",
      name: "Physical",
      short: "Physical",
      angleDeg: 30,
      sampleScore: 7,
      tagline: "Energy, training, sleep, and sobriety",
      question: "Does how you treat your body today support the man you say you want to be?",
      practice: "Move your body with intent, protect your sleep window, and cut one numbing habit that steals tomorrow's energy.",
      templates: [
        { title: "30+ minutes of deliberate strength or cardio training", mode: "rebuild", targetDays: 4 },
        { title: "In bed by target time with screens off", mode: "replace", targetDays: 5 },
        { title: "Zero alcohol or late-night numbing habits", mode: "release", targetDays: 7 }
      ],
      episode: {
        num: "#102",
        title: "Don't Wait Until You Hit Rock Bottom",
        url: "https://open.spotify.com/episode/3Xc0xO8rLDG2o9SoHcSA0v"
      }
    },
    {
      id: "spiritual",
      name: "Spiritual",
      short: "Spiritual",
      angleDeg: 90,
      sampleScore: 6,
      tagline: "Values, purpose, gratitude, and alignment",
      question: "If today were your last day, would your calendar match what you claim matters most?",
      practice: "Spend 10 quiet minutes in stillness, prayer, or gratitude — aligning your daily actions with your deeper purpose.",
      templates: [
        { title: "10 minutes of quiet stillness, meditation, or prayer", mode: "renew", targetDays: 5 },
        { title: "Write 3 grounded gratitudes before starting work", mode: "renew", targetDays: 5 },
        { title: "Review my personal values before making big decisions", mode: "rebuild", targetDays: 2 }
      ],
      episode: {
        num: "#100",
        title: "What If Today Was Your Last Day?",
        url: "https://open.spotify.com/episode/0dDwypqSTRZ5acjMVNeSWg"
      }
    },
    {
      id: "social",
      name: "Social",
      short: "Social",
      angleDeg: 150,
      sampleScore: 5,
      tagline: "Fatherhood, partnership, brotherhood, and service",
      question: "Who in your life gets your full presence — and who can tell you the hard truth?",
      practice: "Listen with intention, put the phone away with the people you love, and reach out to one solid man this week.",
      templates: [
        { title: "Phone-free presence with kids, partner, or family", mode: "renew", targetDays: 5 },
        { title: "Reach out to one trusted friend or mentor honestly", mode: "rebuild", targetDays: 2 },
        { title: "Listen without fixing or interrupting in a tough talk", mode: "replace", targetDays: 3 }
      ],
      episode: {
        num: "#55",
        title: "Five Traits That Define A Humble Man",
        url: "https://open.spotify.com/episode/5QaSjK2ixTkwZzV4gQplYo"
      }
    },
    {
      id: "financial",
      name: "Financial",
      short: "Financial",
      angleDeg: 210,
      sampleScore: 7,
      tagline: "Stewardship, margin, work, and honest numbers",
      question: "Are you steering your money and work with discipline, or avoiding the numbers?",
      practice: "Look directly at your accounts once a week, cut one reactive expense, and put steady effort into meaningful work.",
      templates: [
        { title: "30-minute weekly money and budget review", mode: "rebuild", targetDays: 1 },
        { title: "Pause 24 hours before any unplanned purchase", mode: "release", targetDays: 7 },
        { title: "Complete 1 focused career or income-building block", mode: "renew", targetDays: 3 }
      ],
      episode: {
        num: "#103",
        title: "Men, Have You Settled In Life?",
        url: "https://open.spotify.com/episode/4jKO8PiagpGkOcDl5tOgZG"
      }
    }
  ];

  const CHANGE_MODES = {
    release: {
      id: "release",
      label: "Release",
      desc: "Drop a habit, excuse, or distraction that drains you"
    },
    rebuild: {
      id: "rebuild",
      label: "Rebuild",
      desc: "Put a steady foundation back under your week"
    },
    replace: {
      id: "replace",
      label: "Replace",
      desc: "Swap an old reaction for a disciplined practice"
    },
    renew: {
      id: "renew",
      label: "Renew",
      desc: "Deepen a strength that keeps you grounded"
    }
  };

  function polarPoint(cx, cy, radius, angleDeg) {
    const rad = (angleDeg * Math.PI) / 180;
    return {
      x: cx + radius * Math.cos(rad),
      y: cy + radius * Math.sin(rad)
    };
  }

  /**
   * Renders a crisp, accessible 6-axis SVG Compass Radar chart.
   */
  function renderCompassSvg(options) {
    const {
      scores,
      previousScores = null,
      activeFacetId = null,
      theme = "light",
      interactive = false
    } = options;

    const vbW = 440;
    const vbH = 380;
    const cx = vbW / 2;
    const cy = vbH / 2;
    const maxR = 114;
    const labelR = 134;

    const isDark = theme === "dark";
    const ringStroke = isDark ? "rgba(235, 240, 246, 0.16)" : "rgba(27, 47, 73, 0.15)";
    const axisStroke = isDark ? "rgba(235, 240, 246, 0.18)" : "rgba(27, 47, 73, 0.18)";
    const fillCurrent = isDark ? "rgba(207, 125, 58, 0.26)" : "rgba(27, 47, 73, 0.18)";
    const strokeCurrent = isDark ? "#e0914e" : "#1b2f49";
    const fillPrev = isDark ? "rgba(235, 240, 246, 0.08)" : "rgba(207, 125, 58, 0.12)";
    const strokePrev = isDark ? "rgba(235, 240, 246, 0.45)" : "#9c5620";
    const labelColor = isDark ? "rgba(235, 240, 246, 0.92)" : "#1b2f49";
    const activeLabelColor = isDark ? "#e0914e" : "#9c5620";
    const dotBg = isDark ? "#0c1623" : "#fbfcfd";

    const rings = [2, 4, 6, 8, 10].map((level) => {
      const r = (level / 10) * maxR;
      const pts = FACETS.map((f) => {
        const p = polarPoint(cx, cy, r, f.angleDeg);
        return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
      }).join(" ");
      return `<polygon points="${pts}" fill="none" stroke="${ringStroke}" stroke-width="${level === 10 ? 1.25 : 1}" />`;
    }).join("");

    const axes = FACETS.map((f) => {
      const p = polarPoint(cx, cy, maxR, f.angleDeg);
      return `<line x1="${cx}" y1="${cy}" x2="${p.x.toFixed(1)}" y2="${p.y.toFixed(1)}" stroke="${axisStroke}" stroke-width="1" />`;
    }).join("");

    let prevPoly = "";
    if (previousScores) {
      const prevPts = FACETS.map((f) => {
        const val = Math.max(1, Math.min(10, Number(previousScores[f.id] || 5)));
        const p = polarPoint(cx, cy, (val / 10) * maxR, f.angleDeg);
        return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
      }).join(" ");
      prevPoly = `<polygon points="${prevPts}" fill="${fillPrev}" stroke="${strokePrev}" stroke-width="1.5" stroke-dasharray="4 4" />`;
    }

    const currentCoords = FACETS.map((f) => {
      const val = Math.max(1, Math.min(10, Number(scores[f.id] || 5)));
      const pt = polarPoint(cx, cy, (val / 10) * maxR, f.angleDeg);
      return { facet: f, val, pt };
    });

    const currPolyPts = currentCoords.map((c) => `${c.pt.x.toFixed(1)},${c.pt.y.toFixed(1)}`).join(" ");
    const currPoly = `<polygon points="${currPolyPts}" fill="${fillCurrent}" stroke="${strokeCurrent}" stroke-width="2.2" stroke-linejoin="round" />`;

    const dots = currentCoords.map(({ facet, val, pt }) => {
      const isActive = activeFacetId === facet.id;
      const r = isActive ? 6.5 : 4.5;
      const stroke = isActive ? "#cf7d3a" : strokeCurrent;
      const fill = isActive ? "#cf7d3a" : dotBg;
      return `<circle cx="${pt.x.toFixed(1)}" cy="${pt.y.toFixed(1)}" r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="2" ${interactive ? `data-facet-dot="${facet.id}" style="cursor:pointer"` : ""}><title>${facet.name}: ${val}/10</title></circle>`;
    }).join("");

    const labels = FACETS.map((f) => {
      const val = Math.max(1, Math.min(10, Number(scores[f.id] || 5)));
      const p = polarPoint(cx, cy, labelR, f.angleDeg);
      const isActive = activeFacetId === f.id;
      let anchor = "middle";
      if (Math.cos((f.angleDeg * Math.PI) / 180) > 0.3) anchor = "start";
      if (Math.cos((f.angleDeg * Math.PI) / 180) < -0.3) anchor = "end";
      const dy = f.angleDeg === -90 ? -12 : f.angleDeg === 90 ? 12 : -2;
      const scoreDy = dy + 15;
      return `
        <g ${interactive ? `data-facet-label="${f.id}" style="cursor:pointer"` : ""}>
          <text x="${p.x.toFixed(1)}" y="${(p.y + dy).toFixed(1)}" text-anchor="${anchor}" fill="${isActive ? activeLabelColor : labelColor}" font-family="Inter, sans-serif" font-size="11.5" font-weight="${isActive ? 700 : 600}" letter-spacing="0.05em">${f.short.toUpperCase()}</text>
          <text x="${p.x.toFixed(1)}" y="${(p.y + scoreDy).toFixed(1)}" text-anchor="${anchor}" fill="${isDark ? "rgba(224, 145, 78, 0.92)" : "#526275"}" font-family="JetBrains Mono, monospace" font-size="10.5">${val}/10</text>
        </g>
      `;
    }).join("");

    return `
      <svg viewBox="0 0 ${vbW} ${vbH}" style="width:100%;height:auto;" role="img" aria-label="6-Facet Life Compass chart showing scores for Mental, Emotional, Physical, Spiritual, Social, and Financial life">
        ${rings}
        ${axes}
        ${prevPoly}
        ${currPoly}
        ${dots}
        <circle cx="${cx}" cy="${cy}" r="3" fill="#cf7d3a" />
        ${labels}
      </svg>
    `;
  }

  global.CTP_FRAMEWORK = {
    FACETS,
    CHANGE_MODES,
    renderCompassSvg
  };
})(window);
