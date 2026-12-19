import { useEffect, useRef, useState } from "react";
type State =
  "idle" | "issued" | "submitting" | "settled" | "duplicateBlocked" | "unknown";
export function ClearingPress({
  mode,
  state = "idle",
}: {
  mode: "illustration" | "live";
  state?: State;
}) {
  const demo = mode === "illustration",
    paid = demo || state === "settled" || state === "duplicateBlocked",
    stop = demo || state === "duplicateBlocked";
  const ref = useRef<HTMLElement>(null);
  const [visible, show] = useState(true);
  useEffect(() => {
    if (!window.IntersectionObserver) return;
    const observer = new IntersectionObserver(([e]) => show(e.isIntersecting));
    observer.observe(ref.current!);
    return () => observer.disconnect();
  }, []);
  return (
    <figure ref={ref} className={mode + (visible ? "" : " pause")}>
      <figcaption>
        <span>
          {demo
            ? "FIG. 01 / CLEARING PRESS"
            : "LIVE / " +
              state
                .replace("duplicateBlocked", "duplicate blocked")
                .toUpperCase()}
        </span>
        <span> A / B → ≤1</span>
      </figcaption>
      <svg
        role="img"
        aria-label={`Two payment rails converge on one merchant and invoice ID. ${demo ? "Illustration: A settles, B stops at the latch." : state}`}
        viewBox="0 0 640 365"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
      >
        <defs>
          <pattern id={mode} width="7" height="7" patternUnits="userSpaceOnUse">
            <path d="M0 7L7 0" opacity=".42" />
          </pattern>
        </defs>
        {Array.from({ length: 59 }, (_, i) => (
          <path
            key={i}
            opacity=".45"
            d={`M${30 + i * 10} 18v${i % 5 ? 5 : 11}`}
          />
        ))}
        <path
          opacity=".45"
          strokeDasharray="5 7"
          d="M10 187H630M335 31V340M28 66H252M28 307H252"
        />
        {[0, 1].map((i) => (
          <g
            key={i}
            transform={`translate(0 ${i ? 374 : 0}) scale(1 ${i ? -1 : 1})`}
          >
            <path
              className="rail"
              d="M26 77H156Q178 77 194 93L256 155M26 133H139L216 210"
            />
            <path strokeDasharray="8 6" d="M26 105H150L232 187" />
            <path d="M147 97l9 9-10 5" />
          </g>
        ))}
        {[0, 1].map((i) => (
          <g
            key={i}
            className={i && stop ? "slipB" : !i && paid ? "slipA" : ""}
          >
            <g transform={`translate(40 ${i ? 247 : 83})`}>
              <rect className="paper" width="86" height="44" />
              <text x="10" y="30" fontSize="24">
                {i ? "B" : "A"}
              </text>
              <path d="M38 12h37M38 21h25M38 30h29" />
            </g>
          </g>
        ))}
        <path d="M395 159H608M395 215H608M415 187h65m-14-9 14 9-14 9" />
        <path className="paper" d="M236 90h198v185H236z" />
        <path
          fill={`url(#${mode})`}
          d="M236 90h26v185h-26zM408 90h26v185h-26zM218 275h234v18H218z"
        />
        <path className="solid" d="M222 80h226v28H222zM257 255h156v20H257z" />
        <path className="paper" d="M299 48h72v32h-72zM285 43h100v11H285z" />
        <path d="M314 109v50h42v-50" className="paper" />
        <path d="M320 111v45m30-45v45" opacity=".45" />
        <g className={paid ? "stamp" : ""}>
          <path className="paper" d="M303 109h64v33h-64z" />
          <path fill={`url(#${mode})`} d="M277 142h116v29H277z" />
          <path className="solid" d="M272 171h126v9H272z" />
        </g>
        {[246, 424].map((x) => (
          <g key={x}>
            {[94, 284].map((y) => (
              <circle key={y} cx={x} cy={y} r="5" className="paper" />
            ))}
          </g>
        ))}
        <path d="M236 116h26m146 0h26m-198 132h26m146 0h26" strokeWidth="3" />
        <path d="M266 233h138v12H266zM335 293v22" />
        <text textAnchor="middle" x="335" y="338">
          (merchant, invoice ID)
        </text>
        <g className={paid ? "latch" : "openLatch"}>
          <path strokeWidth="10" d="M216 249v-52" />
          <circle cx="216" cy="246" r="8" className="paper" />
        </g>
        {stop && (
          <g className="stop">
            <path strokeWidth="5" d="M189 232l19 19m0-19-19 19" />
          </g>
        )}
        <g transform="translate(494 116)">
          <path
            className="paper"
            d="M0 0H108V141l-9-7-9 7-9-7-9 7-9-7-9 7-9-7-9 7-9-7-9 7-9-7-9 7Z"
          />
          <path d="M13 16h82M13 26h42M13 36h68M13 113h82" />
          {paid && (
            <g className="seal">
              <circle cx="54" cy="75" r="29" strokeWidth="3" />
              <path strokeWidth="6" d="M38 75l12 12 20-24" />
            </g>
          )}
        </g>
        <text x="548" y="98" textAnchor="middle">
          RECEIPT
        </text>
        <text x="32" y="173">
          PAYER A
        </text>
        <text x="32" y="215">
          PAYER B
        </text>
      </svg>
      <svg
        className="phonePress"
        viewBox="0 0 330 270"
        stroke="currentColor"
        fill="none"
        strokeWidth="1.5"
        role="img"
        aria-label={
          demo ? "Illustration: two payers, one invoice, one receipt" : state
        }
      >
        <path
          className="rail"
          d="M55 10v55l65 42m-23-97v35l60 42m118-77v55l-65 42m23-97v35l-60 42"
        />
        <path className="paper" d="M39 13h74v28H39zM217 13h74v28h-74z" />
        <text x="49" y="32">
          PAYER A
        </text>
        <text x="227" y="32">
          PAYER B
        </text>
        <path strokeDasharray="4 4" d="M76 42v12l65 44m113-56v12l-30 20" />
        <path d="M129 98h12l-3-11" />
        <path className="solid" d="M84 105h162v9H84zm0 48h162v9H84z" />
        <path className="paper" d="M66 114h198v39H66z" />
        <text x="165" y="138" textAnchor="middle">
          (merchant, invoice ID)
        </text>
        <path
          strokeWidth="6"
          d="M212 93h38"
          className={paid ? "latch" : "openLatch"}
        />
        {stop && (
          <path d="M229 67l15 15m0-15-15 15" className="stop" strokeWidth="4" />
        )}
        <path d="M146 162v41m38-41v41m-19-35v24m-6-6 6 6 6-6" />
        <path
          className="paper"
          d="M99 203h132v47l-11-5-11 5-11-5-11 5-11-5-11 5-11-5-11 5-11-5-11 5-11-5-11 5Z"
        />
        <text x="115" y="230">
          RECEIPT
        </text>
        {paid && (
          <path className="seal" d="M185 222l7 7 15-15" strokeWidth="4" />
        )}
      </svg>
      <small>
        {demo
          ? "How it works · Illustration, not live data"
          : "Session only · " +
            (stop
              ? "B stopped in simulation"
              : paid
                ? "Settlement confirmed"
                : "No confirmed settlement shown")}
      </small>
    </figure>
  );
}
