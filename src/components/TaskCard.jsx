import { LANGUAGE_LABELS } from '../constants/languages';
import { difficultyClass } from '../constants/difficulties';
import { stripHtml } from '../utils/html';
import './TaskCard.css';

export default function TaskCard({ task, active, onSelect, solved = false }) {
  const label = `${task.title}. ${stripHtml(task.description)}`;

  return (
    <button
      type="button"
      className={`taskCard ${active ? 'active' : ''} ${solved ? 'solved' : ''}`}
      onClick={() => onSelect(task.id)}
      aria-label={label}
    >
      <div className="taskTitleRow">
        <span className="taskTitle">{task.title}</span>
        {solved ? (
          <span className="taskSolvedBadge" title="Задача решена">
            ✓
          </span>
        ) : null}
      </div>
      <div className="taskExcerpt" dangerouslySetInnerHTML={{ __html: task.description }} />
      <div className="taskCardFooter">
        <span className="taskLangBadge">
          {LANGUAGE_LABELS[task.language] || task.language || 'JS'}
        </span>
        <span className="taskCategory">{task.category}</span>
        {task.difficulty ? (
          <span className={`taskDifficulty ${difficultyClass(task.difficulty)}`}>
            {task.difficulty}
          </span>
        ) : null}
      </div>
    </button>
  );
}
