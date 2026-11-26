import Link from "next/link";
import { CabinetPeek } from "@/components/landing/CabinetPeek";
import { EnableMotion } from "@/components/landing/EnableMotion";
import "./landing.css";

const bottles = [
  {
    src: "/landing/pharmacy-bottle-jugenstil-1-hg.jpg",
    width: 1920,
    height: 3383,
    alt: "Green glass apothecary bottle labelled Aq. phenolata.",
    className: "shot tall",
  },
  {
    src: "/landing/bottle-apothecary.jpg",
    width: 1920,
    height: 2560,
    alt: "Clear glass apothecary bottle labelled glycerine rose water.",
    className: "shot",
  },
  {
    src: "/landing/pharmacy-bottles-blue-hg.jpg",
    width: 1920,
    height: 1928,
    alt: "Two blue glass pharmacy bottles.",
    className: "shot wide",
  },
  {
    src: "/landing/pharmacy-bottle-jugenstil-3-hg.jpg",
    width: 1920,
    height: 1346,
    alt: "Green pharmacy bottle on its side, stopper beside it.",
    className: "shot low",
  },
];

export default function HomePage() {
  return (
    <div className="landing" id="content">
      <EnableMotion />
      <header className="top">
        <Link className="brand" href="/">
          <svg viewBox="0 0 32 32" aria-hidden="true">
            <rect x="9" y="2" width="14" height="28" rx="7" fill="currentColor" />
            <rect x="9" y="15" width="14" height="2" fill="#ffffff" />
          </svg>
          Cabinet
        </Link>
        <nav aria-label="Pages">
          <Link href="/medicines">Medicines</Link>
          <Link href="/reports">Reports</Link>
          <Link className="enter" href="/cabinet">
            Open cabinet
          </Link>
        </nav>
      </header>

      <section className="hero">
        <div className="intro">
          <h1 data-rise style={{ ["--i" as string]: 0 }}>
            Which pack is
            <br />
            past its date.
          </h1>
          <p data-rise style={{ ["--i" as string]: 1 }}>
            Cabinet keeps the medicines at home and marks a pack expired, due within 30 days, or safe.
          </p>
          <Link className="enter" href="/cabinet" data-rise style={{ ["--i" as string]: 2 }}>
            Open cabinet
          </Link>
        </div>
        <div data-rise style={{ ["--i" as string]: 3 }}>
          <CabinetPeek />
        </div>
      </section>

      <section className="rules" id="date">
        <h2 data-rise>One date decides.</h2>
        <div className="spans">
          <article className="span expired" data-rise style={{ ["--i" as string]: 1 }}>
            <p className="when">Before today</p>
            <p>The pack is expired.</p>
          </article>
          <article className="span soon" data-rise style={{ ["--i" as string]: 2 }}>
            <p className="when">30 days</p>
            <p>The pack is due soon.</p>
          </article>
          <article className="span safe" data-rise style={{ ["--i" as string]: 3 }}>
            <p className="when">After that</p>
            <p>The pack is safe.</p>
          </article>
        </div>
      </section>

      <section className="shelf" aria-label="Apothecary glass">
        {bottles.map((bottle, index) => (
          <figure key={bottle.src} className={bottle.className} data-rise style={{ ["--i" as string]: index }}>
            <img src={bottle.src} width={bottle.width} height={bottle.height} alt={bottle.alt} loading="lazy" />
          </figure>
        ))}
      </section>

      <section className="close">
        <div data-rise style={{ ["--i" as string]: 0 }}>
          <h2 data-rise style={{ ["--i" as string]: 1 }}>
            Open the
            <br />
            cabinet.
          </h2>
          <p data-rise style={{ ["--i" as string]: 2 }}>The packs and their dates are on the next screen.</p>
          <Link className="enter" href="/cabinet" data-rise style={{ ["--i" as string]: 3 }}>
            Open cabinet
          </Link>
        </div>
      </section>

      <footer>
        <nav aria-label="Footer">
          <Link href="/cabinet">Cabinet</Link>
          <Link href="/medicines">Medicines</Link>
          <Link href="/reports">Reports</Link>
        </nav>
        <p className="credits">
          Photographs of apothecary glass, not packs from this cabinet.{" "}
          <a href="https://commons.wikimedia.org/wiki/File:Pharmacy-bottle-jugenstil-1_hg.jpg">
            Pharmacy-bottle-jugenstil-1 hg
          </a>{" "}
          by Hannes Grobe, CC BY-SA 4.0.{" "}
          <a href="https://commons.wikimedia.org/wiki/File:Bottle,_apothecary_(AM_629318-1).jpg">Bottle, apothecary</a>,
          CC BY 4.0.{" "}
          <a href="https://commons.wikimedia.org/wiki/File:Pharmacy-bottles-blue_hg.jpg">Pharmacy-bottles-blue hg</a> by
          Hannes Grobe, CC BY-SA 4.0.{" "}
          <a href="https://commons.wikimedia.org/wiki/File:Pharmacy-bottle-jugenstil-3_hg.jpg">
            Pharmacy-bottle-jugenstil-3 hg
          </a>{" "}
          by Hannes Grobe, CC BY-SA 4.0. Via Wikimedia Commons.
        </p>
      </footer>
    </div>
  );
}
