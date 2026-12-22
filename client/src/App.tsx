import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import { Header } from './components/Header';
import { Footer } from './components/Footer';
import { HomePage } from './pages/HomePage';
import { ResultPage } from './pages/ResultPage';
import { AuthPage } from './pages/AuthPage';
import { MyPage } from './pages/MyPage';

/**
 * StackCareer のルートコンポーネント。
 * AuthProvider で認証状態を全体共有し、共通レイアウト（Header / Footer）と URL ルーティングを管理する。
 *
 * @returns {JSX.Element} アプリ全体の JSX 要素
 * @throws {never} 例外は送出しない
 */
export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <div className="min-h-screen flex flex-col bg-slate-50 text-slate-800">
          <Header />
          <div className="flex-1">
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/result" element={<ResultPage />} />
              <Route path="/auth" element={<AuthPage />} />
              <Route path="/mypage" element={<MyPage />} />
              {/* 存在しないURLへアクセスされた場合はトップへ戻す */}
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </div>
          <Footer />
        </div>
      </BrowserRouter>
    </AuthProvider>
  );
}
