import { useEffect, useRef, useState } from "react";
import { ArrowDown, CirclePlay, Pause, Play } from "lucide-react";
import { Link } from "react-router-dom";
import { gooeyToast } from "goey-toast";

export default function VideoHero() {
  const video = useRef(null);
  const [paused, setPaused] = useState(false);
  const [failed, setFailed] = useState(false);
  const handleVideoError = () => {
    setFailed(true);
    gooeyToast.error("Intro video unavailable", { id: "hero-video-error", description: "A static church image is being shown instead." });
  };

  useEffect(() => {
    const reduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    if (reduced && video.current) {
      video.current.pause();
      setPaused(true);
    }
  }, []);

  const toggle = () => {
    if (!video.current) return;
    if (video.current.paused)
      video.current
        .play()
        .then(() => setPaused(false))
        .catch(handleVideoError);
    else {
      video.current.pause();
      setPaused(true);
    }
  };

  return (
    <section
      className={`hero ${failed ? "hero--fallback" : ""}`}
      aria-labelledby="hero-title"
    >
      {!failed && (
        <video
          ref={video}
          className="hero__video"
          autoPlay
          muted
          loop
          playsInline
          preload="metadata"
          poster="/assets/images/hero-poster.webp"
          onError={handleVideoError}
        >
          <source src="/assets/videos/church-intro.webm" type="video/webm" />
          <source src="/assets/videos/church-intro.mp4" type="video/mp4" />
        </video>
      )}
      <div className="hero__shade" />
      <div className="hero__content container">
        <p className="eyebrow eyebrow--light">
          <span /> Welcome to Pentecost Feyiase English Assembly
        </p>
        <h1 id="hero-title">
          A Place to Belong.
          <br />
          <em>A Place to Grow in Faith.</em>
        </h1>
        <p className="hero__copy">
          Experience God’s presence, discover your purpose and grow together in
          a community of faith, love and fellowship.
        </p>
        <div className="hero__actions">
          <a href="#visit" className="button button--yellow">
            Join Us This Sunday
          </a>
          <Link to="/live" className="button button--glass">
            <CirclePlay size={20} /> Watch Live
          </Link>
        </div>
      </div>
      <button
        className="hero__control"
        onClick={toggle}
        aria-label={paused ? "Play background video" : "Pause background video"}
      >
        {paused ? <Play /> : <Pause />}
      </button>
      <a
        className="hero__scroll"
        href="#welcome"
        aria-label="Scroll to welcome section"
      >
        <span>Discover</span>
        <ArrowDown />
      </a>
    </section>
  );
}
