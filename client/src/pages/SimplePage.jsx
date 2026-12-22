import { ArrowRight } from 'lucide-react';

export default function SimplePage({ eyebrow, title, copy, action }) {
  return <main className="simple-page"><div className="simple-page__pattern" /><div className="container simple-page__content"><p className="eyebrow eyebrow--light"><span /> {eyebrow}</p><h1>{title}</h1><p>{copy}</p>{action && <button className="button button--yellow">{action} <ArrowRight size={17} /></button>}</div></main>;
}
