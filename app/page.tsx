'use client';

import { useEffect, useState } from 'react';
import { auth, googleProvider } from '@/lib/firebase';
import { signInWithPopup, signOut, User } from 'firebase/auth';
import Link from 'next/link';

export default function Home() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = auth.onAuthStateChanged((user) => {
      setUser(user);
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  const handleGoogleSignIn = async () => {
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error) {
      console.error('로그인 실패:', error);
      alert('로그인에 실패했습니다.');
    }
  };

  const handleSignOut = async () => {
    try {
      await signOut(auth);
    } catch (error) {
      console.error('로그아웃 실패:', error);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-lg">로딩 중...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 py-12 px-4">
      <div className="max-w-4xl mx-auto">
        <div className="bg-white rounded-lg shadow-xl p-8">
          <h1 className="text-4xl font-bold text-center text-gray-800 mb-2">
            1:1 미팅 스케줄러
          </h1>
          <p className="text-center text-gray-600 mb-8">
            간편하게 미팅을 예약하고 관리하세요
          </p>

          {!user ? (
            <div className="text-center">
              <button
                onClick={handleGoogleSignIn}
                className="bg-white hover:bg-gray-50 text-gray-700 font-semibold py-3 px-6 border border-gray-300 rounded-lg shadow-sm flex items-center justify-center mx-auto space-x-3 transition"
              >
                <svg className="w-6 h-6" viewBox="0 0 24 24">
                  <path
                    fill="#4285F4"
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                  />
                </svg>
                <span>Google로 시작하기</span>
              </button>
              <p className="text-sm text-gray-500 mt-4">
                Google 계정으로 로그인하여 미팅을 예약하거나 관리하세요
              </p>
            </div>
          ) : (
            <div>
              <div className="mb-6 p-4 bg-blue-50 rounded-lg">
                <p className="text-sm text-gray-600">로그인됨:</p>
                <p className="font-semibold text-gray-800">{user.email}</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Link
                  href="/admin"
                  className="block p-6 bg-gradient-to-r from-indigo-500 to-purple-600 text-white rounded-lg shadow-md hover:shadow-lg transition transform hover:-translate-y-1"
                >
                  <h2 className="text-2xl font-bold mb-2">관리자 페이지</h2>
                  <p className="text-blue-100">
                    미팅 프로젝트를 생성하고 시간을 관리하세요
                  </p>
                </Link>

                <div className="p-6 bg-gray-50 rounded-lg shadow-md">
                  <h2 className="text-2xl font-bold mb-2 text-gray-800">
                    미팅 예약
                  </h2>
                  <p className="text-gray-600 mb-4">
                    공유받은 링크로 접속하여 미팅을 예약하세요
                  </p>
                  <p className="text-sm text-gray-500">
                    예: /meeting/[프로젝트ID]
                  </p>
                </div>
              </div>

              <div className="mt-8 text-center">
                <button
                  onClick={handleSignOut}
                  className="text-gray-600 hover:text-gray-800 underline"
                >
                  로그아웃
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

