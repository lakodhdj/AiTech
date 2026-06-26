import { Link } from 'react-router-dom';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import './NotFound.css';

export default function NotFound() {
  useDocumentTitle('Страница не найдена');

  return (
    <section className="notFound">
      <h1>Страница не найдена</h1>
      <p>Похоже, вы попали не туда. Вернитесь на главную страницу.</p>
      <Link className="primaryButton" to="/">
        На главную
      </Link>
    </section>
  );
}
