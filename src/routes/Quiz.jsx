import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { LANGUAGE_LABELS } from '../constants/languages';
import { loadQuiz, loadQuizzes, submitQuizAnswers } from '../services/quizzes';
import './Quiz.css';

function QuizList() {
  useDocumentTitle('Викторина');
  const [quizzes, setQuizzes] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    loadQuizzes()
      .then((list) => {
        if (active) setQuizzes(list);
      })
      .catch((loadError) => {
        if (active) setError(loadError.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return <p className="hint">Загрузка викторин...</p>;
  }

  if (error) {
    return <p className="errorMessage">{error}</p>;
  }

  return (
    <section className="quizPage">
      <header className="quizHeader">
        <h1>Викторина по теории</h1>
        <p>Проверьте знания: один или несколько правильных ответов на вопрос.</p>
      </header>
      <div className="quizGrid">
        {quizzes.map((quiz) => (
          <article key={quiz.id} className="quizCard">
            <h2>{quiz.title}</h2>
            <p>{quiz.description}</p>
            <p className="quizMeta">
              {quiz.language ? LANGUAGE_LABELS[quiz.language] || quiz.language : 'Общее'} ·{' '}
              {quiz.questionCount} вопросов
            </p>
            {quiz.result ? (
              <p className={`quizScore ${quiz.result.passed ? 'passed' : ''}`}>
                Лучший результат: {quiz.result.score}/{quiz.result.total}
                {quiz.result.passed ? ' ✓' : ''}
              </p>
            ) : null}
            <Link className="primaryButton" to={`/quiz/${quiz.id}`}>
              {quiz.result ? 'Пройти снова' : 'Начать'}
            </Link>
          </article>
        ))}
      </div>
    </section>
  );
}

function QuizPlay() {
  const { quizId } = useParams();
  const [quiz, setQuiz] = useState(null);
  const [answers, setAnswers] = useState({});
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useDocumentTitle(quiz?.title ? `Викторина: ${quiz.title}` : 'Викторина');

  useEffect(() => {
    let active = true;
    setResult(null);
    setAnswers({});
    loadQuiz(quizId)
      .then((loaded) => {
        if (active) setQuiz(loaded);
      })
      .catch((loadError) => {
        if (active) setError(loadError.message);
      });
    return () => {
      active = false;
    };
  }, [quizId]);

  const toggleOption = (questionId, optionId, type) => {
    setAnswers((prev) => {
      const current = new Set(prev[questionId] || []);
      if (type === 'single') {
        return { ...prev, [questionId]: [optionId] };
      }
      if (current.has(optionId)) {
        current.delete(optionId);
      } else {
        current.add(optionId);
      }
      return { ...prev, [questionId]: [...current] };
    });
  };

  const allAnswered = useMemo(() => {
    if (!quiz?.questions?.length) {
      return false;
    }
    return quiz.questions.every((question) => (answers[question.id] || []).length > 0);
  }, [quiz, answers]);

  const handleSubmit = async () => {
    setSubmitting(true);
    setError('');
    try {
      const output = await submitQuizAnswers(quizId, answers);
      setResult(output);
    } catch (submitError) {
      setError(submitError.message);
    } finally {
      setSubmitting(false);
    }
  };

  if (error && !quiz) {
    return (
      <section className="quizPage">
        <p className="errorMessage">{error}</p>
        <Link to="/quiz">← К списку</Link>
      </section>
    );
  }

  if (!quiz) {
    return <p className="hint">Загрузка...</p>;
  }

  return (
    <section className="quizPage">
      <Link className="quizBack" to="/quiz">
        ← Все викторины
      </Link>
      <header className="quizHeader">
        <h1>{quiz.title}</h1>
        <p>{quiz.description}</p>
      </header>

      {result ? (
        <div className={`quizResult ${result.passed ? 'passed' : 'failed'}`}>
          <h2>
            {result.passed ? 'Отлично!' : 'Есть ошибки'} — {result.score}/{result.total}
          </h2>
          <ul className="quizResultDetails">
            {result.details?.map((row) => (
              <li key={row.questionId} className={row.correct ? 'ok' : 'bad'}>
                {row.correct ? '✓' : '✗'} Вопрос {row.questionId}
              </li>
            ))}
          </ul>
          <Link className="secondaryButton" to="/quiz">
            К списку викторин
          </Link>
        </div>
      ) : (
        <form
          className="quizForm"
          onSubmit={(event) => {
            event.preventDefault();
            void handleSubmit();
          }}
        >
          {quiz.questions.map((question, index) => (
            <fieldset key={question.id} className="quizQuestion">
              <legend>
                {index + 1}. {question.text}
                {question.type === 'multiple' ? (
                  <span className="quizMultiHint"> (несколько ответов)</span>
                ) : null}
              </legend>
              <div className="quizOptions">
                {question.options.map((option) => {
                  const selected = (answers[question.id] || []).includes(option.id);
                  return (
                    <label key={option.id} className={selected ? 'selected' : ''}>
                      <input
                        type={question.type === 'multiple' ? 'checkbox' : 'radio'}
                        name={question.id}
                        checked={selected}
                        onChange={() => toggleOption(question.id, option.id, question.type)}
                      />
                      <span>{option.text}</span>
                    </label>
                  );
                })}
              </div>
            </fieldset>
          ))}
          {error ? <p className="errorMessage">{error}</p> : null}
          <button type="submit" className="primaryButton" disabled={!allAnswered || submitting}>
            {submitting ? 'Проверка...' : 'Проверить ответы'}
          </button>
        </form>
      )}
    </section>
  );
}

export default function Quiz() {
  const { quizId } = useParams();
  if (quizId) {
    return <QuizPlay />;
  }
  return <QuizList />;
}
