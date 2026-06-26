import { useState } from 'react';
import './TaskTheory.css';

export default function TaskTheory({ theory }) {
  const [open, setOpen] = useState(true);

  if (!theory?.trim()) {
    return null;
  }

  return (
    <section className="taskTheory">
      <button
        type="button"
        className="taskTheoryToggle"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
      >
        <span>Теория к заданию</span>
        <span aria-hidden="true">{open ? '▼' : '▶'}</span>
      </button>
      {open ? (
        <div className="taskTheoryBody" dangerouslySetInnerHTML={{ __html: theory }} />
      ) : null}
    </section>
  );
}
