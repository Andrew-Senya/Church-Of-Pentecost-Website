import { ArrowDown, ArrowRight, CalendarDays, MapPin } from 'lucide-react';
import { Link } from 'react-router-dom';
import SectionHeading from '../components/SectionHeading';
import './about.css';

const churchLocation = 'Pentecost Junction, Feyiase, Ashanti Region, Ghana';
const mapUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(churchLocation)}`;
const imagePath = '/assets/images/';

const activities = [
  {
    title: 'Sunday worship',
    photo: 'about-sunday-worship.jpg',
    alt: 'Members of the congregation standing together during a service',
    description: 'Every Sunday, we gather to praise God, pray together and hear a message from Scripture.',
  },
  {
    title: 'Bible teaching',
    photo: 'about-bible-teaching.jpg',
    alt: 'The congregation facing the front of the church hall',
    description: 'We study the Bible together and talk about how to live out what we learn at home, at work and in our community.',
  },
  {
    title: 'Prayer',
    photo: 'about-church-gathering.jpg',
    alt: 'A wide view of the church hall with the congregation gathered',
    description: 'We make time to pray for one another, our families and our community. You’re welcome to pray with us or ask the church to pray for you.',
  },
  {
    title: 'Fellowship',
    photo: 'about-church-family.jpg',
    alt: 'Adults and children gathered on one side of the church hall',
    description: 'Church is also a place to get to know people across generations, encourage each other and build friendships.',
  },
];

export default function AboutPage() {
  return (
    <main className="about-page">
      <section className="about-hero">
        <div className="container about-hero__layout">
          <div className="about-hero__intro">
            <p className="eyebrow eyebrow--light"><span /> About our church</p>
            <h1>A church family in <em>Feyiase.</em></h1>
            <p>We’re Pentecost Feyiase English Assembly. We gather to worship Jesus, learn from the Bible and care for one another. You’re welcome to join us on Sunday.</p>
            <div className="about-actions">
              <Link className="button button--yellow" to="/events">See service times <ArrowRight size={17} aria-hidden="true" /></Link>
              <a className="about-hero__jump" href="#church-life">Explore church life <ArrowDown size={17} aria-hidden="true" /></a>
            </div>
          </div>
          <figure className="about-hero__photo">
            <img src={`${imagePath}about-church-service.jpg`} alt="A speaker addressing the seated congregation at Feyiase English Assembly" width="1080" height="810" fetchPriority="high" />
          </figure>
        </div>
      </section>

      <section className="section about-life" id="church-life">
        <div className="container">
          <SectionHeading eyebrow="Church life" title="What we do together" />
          <div className="about-life__grid">
            {activities.map(({ title, photo, alt, description }) => (
              <article className="about-activity" key={title}>
                <img src={`${imagePath}${photo}`} alt={alt} width="1080" height="810" loading="lazy" decoding="async" />
                <div className="about-activity__copy">
                  <h3>{title}</h3>
                  <p>{description}</p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="about-visit">
        <div className="container about-visit__layout">
          <div>
            <h2>Join us this Sunday</h2>
            <p><MapPin size={19} aria-hidden="true" /> {churchLocation}</p>
          </div>
          <div className="about-actions">
            <Link className="button button--primary" to="/events"><CalendarDays size={17} aria-hidden="true" /> View church calendar</Link>
            <a className="button button--white" href={mapUrl} target="_blank" rel="noreferrer">Get directions <ArrowRight size={17} aria-hidden="true" /></a>
          </div>
        </div>
      </section>
    </main>
  );
}
