import React, { useId } from "react";

export const JourneyIllustration: React.FC<{ className?: string }> = ({
  className = "",
}) => {
  const id = useId().replace(/:/g, "");
  return (
    <svg
      className={className}
      viewBox="0 0 600 470"
      fill="none"
      role="img"
      aria-label="A blue car travelling along a winding road through green hills"
    >
      <defs>
        <linearGradient
          id={`${id}-sky`}
          x1="300"
          y1="0"
          x2="300"
          y2="470"
          gradientUnits="userSpaceOnUse"
        >
          <stop stopColor="#eaf2ff" />
          <stop offset="1" stopColor="#f7faf4" />
        </linearGradient>
        <linearGradient
          id={`${id}-hill`}
          x1="490"
          y1="150"
          x2="280"
          y2="460"
          gradientUnits="userSpaceOnUse"
        >
          <stop stopColor="#b2d7bb" />
          <stop offset="1" stopColor="#6eaa8c" />
        </linearGradient>
        <clipPath id={`${id}-clip`}>
          <rect x="6" y="6" width="588" height="458" rx="38" />
        </clipPath>
      </defs>
      <g clipPath={`url(#${id}-clip)`}>
        <rect width="600" height="470" fill={`url(#${id}-sky)`} />
        <circle cx="450" cy="96" r="40" fill="#fbdca7" />
        <path
          d="M-30 238C63 133 112 181 186 162C262 142 274 96 356 151C436 205 484 149 628 167V470H-30Z"
          fill="#d6e5d5"
        />
        <path
          d="M-25 309C84 240 135 279 210 208C308 116 402 200 449 226C494 251 552 199 626 228V470H-25Z"
          fill={`url(#${id}-hill)`}
        />
        <path
          d="M0 369C103 365 135 317 216 309C303 301 336 379 426 350C495 328 542 278 605 283V474H0Z"
          fill="#c7ddbf"
        />
        <path
          d="M642 255C493 250 502 305 416 309C330 313 317 252 239 271C155 292 270 353 175 395C137 412 84 430 39 498"
          stroke="#ece7db"
          strokeWidth="78"
        />
        <path
          d="M642 255C493 250 502 305 416 309C330 313 317 252 239 271C155 292 270 353 175 395C137 412 84 430 39 498"
          stroke="#fffdf8"
          strokeWidth="64"
        />
        <path
          d="M642 255C493 250 502 305 416 309C330 313 317 252 239 271C155 292 270 353 175 395C137 412 84 430 39 498"
          stroke="#c7c9be"
          strokeWidth="2"
          strokeDasharray="10 12"
        />
        <g fill="#50856a">
          <path d="M96 241l-17 38h34z" />
          <path d="M116 220l-22 50h44z" />
          <path d="M520 366l-22 47h44z" />
          <path d="M552 348l-27 58h54z" />
        </g>
        <g stroke="#6d8069" strokeWidth="3">
          <path d="M96 273v18M116 263v21M520 406v18M552 400v22" />
        </g>
        <path
          d="M64 93h54M91 80h46M328 70h38"
          stroke="white"
          strokeWidth="12"
          strokeLinecap="round"
        />
        <g transform="translate(350 278) rotate(17)">
          <ellipse
            cx="38"
            cy="39"
            rx="54"
            ry="16"
            fill="#234d5e"
            opacity=".12"
          />
          <rect x="-6" y="4" width="94" height="39" rx="15" fill="#2563eb" />
          <path d="M15 7l11-24h34L76 7" fill="#3979ee" />
          <path d="M30-12h11V4H23zM47-12h10L68 4H47z" fill="#dcecff" />
          <path
            d="M7 15h10M75 16h8"
            stroke="#ecf4ff"
            strokeWidth="4"
            strokeLinecap="round"
          />
          <circle cx="17" cy="40" r="11" fill="#24324a" />
          <circle cx="67" cy="40" r="11" fill="#24324a" />
          <circle cx="17" cy="40" r="4" fill="#d9e1ef" />
          <circle cx="67" cy="40" r="4" fill="#d9e1ef" />
        </g>
        <g transform="translate(245 201)">
          <path
            d="M0 36C0 36 21 18 21 3a21 21 0 10-42 0C-21 18 0 36 0 36Z"
            fill="#234b42"
          />
          <circle cy="2" r="7" fill="#e7f5df" />
        </g>
        <circle
          cx="245"
          cy="246"
          r="11"
          stroke="#234b42"
          strokeWidth="2"
          opacity=".3"
        />
        <path
          d="M239 116c-31-13-52-7-67 6"
          stroke="#8cae99"
          strokeWidth="2"
          strokeLinecap="round"
        />
      </g>
      <rect
        x="6.5"
        y="6.5"
        width="587"
        height="457"
        rx="37.5"
        stroke="#dce7e4"
      />
    </svg>
  );
};
