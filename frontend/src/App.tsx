import { Routes, Route } from 'react-router-dom';
import { Home } from './pages/Home';
import { Listing } from './pages/Listing';
import { Article } from './pages/Article';
import { Login } from './pages/admin/Login';
import { Admin } from './pages/admin/Admin';
import { Contact } from './pages/Contact';
import { SearchPage } from './pages/SearchPage';

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/category/:category" element={<Listing />} />
      <Route path="/videos" element={<Listing />} />
      <Route path="/posts/:id" element={<Article />} />
      <Route path="/auth/login" element={<Login />} />
      <Route path="/auth/dashboard/*" element={<Admin />} />
      <Route path="/contact" element={<Contact />} />
      <Route path="/search" element={<SearchPage />} />
      <Route path="/news/:items" element={<SearchPage />} />
      <Route path="*" element={<Listing />} />
    </Routes>
  );
}
