'use client';

import { useEffect, useState } from 'react';
import { auth, db, googleProvider } from '@/lib/firebase';
import { signInWithPopup, User } from 'firebase/auth';
import { doc, getDoc, runTransaction } from 'firebase/firestore';
import { MeetingProject, TimeSlot } from '@/types';
import { useParams } from 'next/navigation';

export default function MeetingBookingPage() {
  const params = useParams();
  const projectId = params.id as string;

  const [user, setUser] = useState<User | null>(null);
  const [project, setProject] = useState<MeetingProject | null>(null);
  const [loading, setLoading] = useState(true);
  const [booking, setBooking] = useState(false);

  useEffect(() => {
    const unsubscribe = auth.onAuthStateChanged((user) => {
      setUser(user);
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    loadProject();
  }, [projectId]);

  const loadProject = async () => {
    try {
      const docRef = doc(db, 'meetingProjects', projectId);
      const docSnap = await getDoc(docRef);

      if (docSnap.exists()) {
        setProject({ id: docSnap.id, ...docSnap.data() } as MeetingProject);
      } else {
        alert('프로젝트를 찾을 수 없습니다.');
      }
    } catch (error) {
      console.error('프로젝트 로드 실패:', error);
      alert('프로젝트 로드에 실패했습니다.');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error) {
      console.error('로그인 실패:', error);
      alert('로그인에 실패했습니다.');
    }
  };

  const handleBookSlot = async (slotId: string) => {
    if (!user || !project) return;

    // 관리자는 예약할 수 없음
    if (user.uid === project.adminUid) {
      alert('관리자는 예약할 수 없습니다.');
      return;
    }

    if (booking) return;
    setBooking(true);

    try {
      const projectRef = doc(db, 'meetingProjects', projectId);

      // Firestore 트랜잭션으로 동시성 제어
      const result = await runTransaction(db, async (transaction) => {
        const projectDoc = await transaction.get(projectRef);

        if (!projectDoc.exists()) {
          throw new Error('프로젝트를 찾을 수 없습니다.');
        }

        const projectData = projectDoc.data() as Omit<MeetingProject, 'id'>;
        const timeSlots = projectData.timeSlots;
        const slotIndex = timeSlots.findIndex((s) => s.id === slotId);

        if (slotIndex === -1) {
          throw new Error('슬롯을 찾을 수 없습니다.');
        }

        const slot = timeSlots[slotIndex];

        // 이미 예약되었는지 확인
        if (slot.bookedBy) {
          throw new Error('이미 예약된 시간입니다.');
        }

        // 예약 가능한지 확인
        if (!slot.isAvailable) {
          throw new Error('예약할 수 없는 시간입니다.');
        }

        // 슬롯 업데이트
        timeSlots[slotIndex] = {
          ...slot,
          bookedBy: user.email!,
          bookedAt: Date.now(),
        };

        transaction.update(projectRef, { timeSlots });

        return timeSlots[slotIndex];
      });

      // 트랜잭션 성공 - 이메일 발송
      await sendBookingEmail(result, project);

      alert('예약이 완료되었습니다! 이메일을 확인해주세요.');
      await loadProject(); // 프로젝트 새로고침
    } catch (error: any) {
      console.error('예약 실패:', error);
      if (error.message.includes('이미 예약된')) {
        alert('죄송합니다. 다른 사용자가 먼저 예약했습니다. 다른 시간을 선택해주세요.');
      } else {
        alert(error.message || '예약에 실패했습니다.');
      }
      await loadProject(); // 최신 상태로 새로고침
    } finally {
      setBooking(false);
    }
  };

  const sendBookingEmail = async (slot: TimeSlot, project: MeetingProject) => {
    try {
      await fetch('/api/send-email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerEmail: slot.bookedBy,
          adminEmail: project.adminEmail,
          projectTitle: project.title,
          slotStart: slot.startTime,
          slotEnd: slot.endTime,
        }),
      });
    } catch (error) {
      console.error('이메일 발송 실패:', error);
      // 이메일 실패해도 예약은 완료된 것으로 처리
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-lg">로딩 중...</div>
      </div>
    );
  }

  if (!project) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-800 mb-2">프로젝트를 찾을 수 없습니다</h1>
          <p className="text-gray-600">링크를 다시 확인해주세요.</p>
        </div>
      </div>
    );
  }

  if (!project.isActive) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-800 mb-2">비활성화된 프로젝트</h1>
          <p className="text-gray-600">이 미팅은 현재 예약을 받지 않습니다.</p>
        </div>
      </div>
    );
  }

  const availableSlots = project.timeSlots.filter((s) => s.isAvailable && !s.bookedBy);
  const bookedSlots = project.timeSlots.filter((s) => s.bookedBy);

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 to-pink-100 py-12 px-4">
      <div className="max-w-4xl mx-auto">
        <div className="bg-white rounded-lg shadow-xl p-8">
          <h1 className="text-3xl font-bold text-gray-800 mb-2">{project.title}</h1>
          <p className="text-gray-600 mb-6">{project.description}</p>

          {!user ? (
            <div className="text-center py-8">
              <p className="text-gray-700 mb-4">예약하려면 로그인이 필요합니다</p>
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
                <span>Google로 로그인</span>
              </button>
            </div>
          ) : (
            <div>
              <div className="mb-6 p-4 bg-blue-50 rounded-lg">
                <p className="text-sm text-gray-600">로그인됨:</p>
                <p className="font-semibold text-gray-800">{user.email}</p>
              </div>

              {availableSlots.length === 0 ? (
                <div className="text-center py-8">
                  <p className="text-lg text-gray-700">현재 예약 가능한 시간이 없습니다.</p>
                </div>
              ) : (
                <div>
                  <h2 className="text-xl font-bold text-gray-800 mb-4">
                    예약 가능한 시간 ({availableSlots.length}개)
                  </h2>
                  <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
                    {availableSlots.map((slot) => (
                      <button
                        key={slot.id}
                        onClick={() => handleBookSlot(slot.id)}
                        disabled={booking}
                        className={`p-4 rounded-lg border-2 transition transform hover:scale-105 ${
                          booking
                            ? 'bg-gray-100 border-gray-300 cursor-not-allowed'
                            : 'bg-green-50 border-green-500 hover:bg-green-100 hover:shadow-md'
                        }`}
                      >
                        <div className="text-center">
                          <p className="font-semibold text-gray-800">
                            {new Date(slot.startTime).toLocaleDateString('ko-KR', {
                              month: 'long',
                              day: 'numeric',
                            })}
                          </p>
                          <p className="text-lg font-bold text-green-700">
                            {new Date(slot.startTime).toLocaleTimeString('ko-KR', {
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </p>
                          <p className="text-sm text-gray-600">
                            ~{' '}
                            {new Date(slot.endTime).toLocaleTimeString('ko-KR', {
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </p>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {bookedSlots.length > 0 && (
                <div className="mt-8">
                  <h2 className="text-xl font-bold text-gray-800 mb-4">
                    이미 예약된 시간 ({bookedSlots.length}개)
                  </h2>
                  <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
                    {bookedSlots.map((slot) => (
                      <div
                        key={slot.id}
                        className="p-4 rounded-lg border-2 border-gray-300 bg-gray-100"
                      >
                        <div className="text-center">
                          <p className="font-semibold text-gray-600">
                            {new Date(slot.startTime).toLocaleDateString('ko-KR', {
                              month: 'long',
                              day: 'numeric',
                            })}
                          </p>
                          <p className="text-lg font-bold text-gray-500">
                            {new Date(slot.startTime).toLocaleTimeString('ko-KR', {
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </p>
                          <p className="text-sm text-gray-500">예약됨</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

