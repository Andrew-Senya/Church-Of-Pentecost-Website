import { useEffect, useRef, useState } from "react";
import { ArrowDown, CirclePlay, Pause, Play } from "lucide-react";
import { Link } from "react-router-dom";
import { gooeyToast } from "goey-toast";
import LiveStatus from "./LiveStatus";

export default function VideoHero({ livePage = false, service }) {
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
      className={`hero${livePage ? " hero--live" : ""}${failed ? " hero--fallback" : ""}`}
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
          <span /> {livePage ? "Pentecost Feyiase English Assembly" : "Welcome to Pentecost Feyiase English Assembly"}
        </p>
        {(service?.isLive || (livePage && service)) && <div className="hero__live-status" role="status"><LiveStatus isLive={service.isLive} /></div>}
        <h1 id="hero-title">
          {livePage ? <>Live <em>Worship.</em></> : <>A Place to Belong.<br /><em>A Place to Grow in Faith.</em></>}
        </h1>
        <p className="hero__copy">
          {livePage ? "Join Pentecost Feyiase for worship, prayer and the Word from wherever you are."
            : "Experience God’s presence, discover your purpose and grow together in a community of faith, love and fellowship."}
        </p>
        <div className="hero__actions">
          {livePage ? (
            <Link to="/events" className="button button--yellow">Join Us This Sunday</Link>
          ) : (
            <a href="#visit" className="button button--yellow">Join Us This Sunday</a>
          )}
          {livePage ? (
            <a href="#live-stream" className={`button ${service?.isLive ? "button--red" : "button--glass"}`}><CirclePlay size={20} aria-hidden="true" /> Watch Live</a>
          ) : (
            <Link to="/live" className={`button ${service?.isLive ? "button--red" : "button--glass"}`}><CirclePlay size={20} aria-hidden="true" /> Watch Live</Link>
          )}
        </div>
      </div>
      {!failed && (
        <button
          type="button"
          className="hero__control"
          onClick={toggle}
          aria-label={paused ? "Play background video" : "Pause background video"}
        >
          {paused ? <Play /> : <Pause />}
        </button>
      )}
      <a
        className="hero__scroll"
        href={livePage ? "#live-stream" : "#welcome"}
        aria-label={livePage ? "Discover the live broadcast" : "Scroll to welcome section"}
      >
        <span>Discover</span>
        <ArrowDown />
      </a>
    </section>
  );
}
