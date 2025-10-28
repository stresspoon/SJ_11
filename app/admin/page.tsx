'use client';

import { useEffect, useState } from 'react';
import { auth, db } from '@/lib/firebase';
import { User } from 'firebase/auth';
import {
  collection,
  addDoc,
  query,
  where,
  getDocs,
  doc,
  updateDoc,
  onSnapshot,
} from 'firebase/firestore';
import { MeetingProject, TimeSlot } from '@/types';
import { useRouter } from 'next/navigation';

export default function AdminPage() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [projects, setProjects] = useState<MeetingProject[]>([]);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [startDate, setStartDate] = useState('');
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('18:00');
  const [slotDuration, setSlotDuration] = useState(30);
  const [blockedSlots, setBlockedSlots] = useState<Set<string>>(new Set());
  const router = useRouter();

  useEffect(() => {
    const unsubscribe = auth.onAuthStateChanged((user) => {
      setUser(user);
      setLoading(false);
      if (!user) {
        router.push('/');
      }
    });
    return () => unsubscribe();
  }, [router]);

  useEffect(() => {
    if (!user) return;

    const q = query(
      collection(db, 'meetingProjects'),
      where('adminUid', '==', user.uid)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const projectsData = snapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      })) as MeetingProject[];
      setProjects(projectsData);
    });

    return () => unsubscribe();
  }, [user]);

  const generateTimeSlots = (): TimeSlot[] => {
    const slots: TimeSlot[] = [];
    const [startHour, startMinute] = startTime.split(':').map(Number);
    const [endHour, endMinute] = endTime.split(':').map(Number);

    const startMinutes = startHour * 60 + startMinute;
    const endMinutes = endHour * 60 + endMinute;

    for (let minutes = startMinutes; minutes < endMinutes; minutes += slotDuration) {
      const hour = Math.floor(minutes / 60);
      const minute = minutes % 60;
      const nextMinutes = minutes + slotDuration;
      const nextHour = Math.floor(nextMinutes / 60);
      const nextMinute = nextMinutes % 60;

      const slotStart = new Date(startDate);
      slotStart.setHours(hour, minute, 0, 0);

      const slotEnd = new Date(startDate);
      slotEnd.setHours(nextHour, nextMinute, 0, 0);

      const slotId = `${hour}-${minute}`;
      const isBlocked = blockedSlots.has(slotId);

      slots.push({
        id: slotId,
        startTime: slotStart.toISOString(),
        endTime: slotEnd.toISOString(),
        isAvailable: !isBlocked,
      });
    }

    return slots;
  };

  const toggleSlotBlock = (slotId: string) => {
    const newBlocked = new Set(blockedSlots);
    if (newBlocked.has(slotId)) {
      newBlocked.delete(slotId);
    } else {
      newBlocked.add(slotId);
    }
    setBlockedSlots(newBlocked);
  };

  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    try {
      const timeSlots = generateTimeSlots();
      const projectData: Omit<MeetingProject, 'id'> = {
        title,
        description,
        adminEmail: user.email!,
        adminUid: user.uid,
        createdAt: Date.now(),
        timeSlots,
        isActive: true,
      };

      const docRef = await addDoc(collection(db, 'meetingProjects'), projectData);
      alert(`프로젝트가 생성되었습니다!\n공유 링크: ${window.location.origin}/meeting/${docRef.id}`);
      setShowCreateForm(false);
      resetForm();
    } catch (error) {
      console.error('프로젝트 생성 실패:', error);
      alert('프로젝트 생성에 실패했습니다.');
    }
  };

  const resetForm = () => {
    setTitle('');
    setDescription('');
    setStartDate('');
    setStartTime('09:00');
    setEndTime('18:00');
    setSlotDuration(30);
    setBlockedSlots(new Set());
  };

  const toggleProjectStatus = async (projectId: string, currentStatus: boolean) => {
    try {
      await updateDoc(doc(db, 'meetingProjects', projectId), {
        isActive: !currentStatus,
      });
    } catch (error) {
      console.error('상태 변경 실패:', error);
      alert('상태 변경에 실패했습니다.');
    }
  };

  const copyLink = (projectId: string) => {
    const link = `${window.location.origin}/meeting/${projectId}`;
    navigator.clipboard.writeText(link);
    alert('링크가 복사되었습니다!');
  };

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center">로딩 중...</div>;
  }

  if (!user) {
    return null;
  }

  const previewSlots = startDate ? generateTimeSlots() : [];

  return (
    <div className="min-h-screen bg-gray-50 py-8 px-4">
      <div className="max-w-6xl mx-auto">
        <div className="bg-white rounded-lg shadow-md p-6 mb-6">
          <div className="flex justify-between items-center mb-4">
            <h1 className="text-3xl font-bold text-gray-800">관리자 페이지</h1>
            <button
              onClick={() => router.push('/')}
              className="text-blue-600 hover:text-blue-800"
            >
              홈으로
            </button>
          </div>
          <p className="text-gray-600">로그인: {user.email}</p>
        </div>

        <div className="mb-6">
          <button
            onClick={() => setShowCreateForm(!showCreateForm)}
            className="bg-indigo-600 hover:bg-indigo-700 text-white font-semibold py-3 px-6 rounded-lg shadow-md transition"
          >
            {showCreateForm ? '취소' : '+ 새 미팅 프로젝트 만들기'}
          </button>
        </div>

        {showCreateForm && (
          <div className="bg-white rounded-lg shadow-md p-6 mb-6">
            <h2 className="text-2xl font-bold mb-4 text-gray-800">새 미팅 프로젝트</h2>
            <form onSubmit={handleCreateProject}>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    프로젝트 제목
                  </label>
                  <input
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    required
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                    placeholder="예: 상담 미팅"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    설명
                  </label>
                  <textarea
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    required
                    rows={3}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                    placeholder="미팅에 대한 설명을 입력하세요"
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      날짜
                    </label>
                    <input
                      type="date"
                      value={startDate}
                      onChange={(e) => setStartDate(e.target.value)}
                      required
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      시작 시간
                    </label>
                    <input
                      type="time"
                      value={startTime}
                      onChange={(e) => setStartTime(e.target.value)}
                      required
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      종료 시간
                    </label>
                    <input
                      type="time"
                      value={endTime}
                      onChange={(e) => setEndTime(e.target.value)}
                      required
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    슬롯 간격 (분)
                  </label>
                  <select
                    value={slotDuration}
                    onChange={(e) => setSlotDuration(Number(e.target.value))}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                  >
                    <option value={15}>15분</option>
                    <option value={30}>30분</option>
                    <option value={60}>1시간</option>
                  </select>
                </div>

                {previewSlots.length > 0 && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      불가능한 시간 선택 (클릭하여 차단)
                    </label>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-2 max-h-64 overflow-y-auto p-4 bg-gray-50 rounded-lg">
                      {previewSlots.map((slot) => (
                        <button
                          key={slot.id}
                          type="button"
                          onClick={() => toggleSlotBlock(slot.id)}
                          className={`px-3 py-2 rounded text-sm font-medium transition ${
                            blockedSlots.has(slot.id)
                              ? 'bg-red-500 text-white'
                              : 'bg-green-100 text-green-800 hover:bg-green-200'
                          }`}
                        >
                          {new Date(slot.startTime).toLocaleTimeString('ko-KR', {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </button>
                      ))}
                    </div>
                    <p className="text-xs text-gray-500 mt-2">
                      녹색: 예약 가능 | 빨간색: 차단됨
                    </p>
                  </div>
                )}

                <button
                  type="submit"
                  className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-semibold py-3 px-6 rounded-lg shadow-md transition"
                >
                  프로젝트 생성
                </button>
              </div>
            </form>
          </div>
        )}

        <div className="bg-white rounded-lg shadow-md p-6">
          <h2 className="text-2xl font-bold mb-4 text-gray-800">내 미팅 프로젝트</h2>
          {projects.length === 0 ? (
            <p className="text-gray-600">아직 생성된 프로젝트가 없습니다.</p>
          ) : (
            <div className="space-y-4">
              {projects.map((project) => (
                <div
                  key={project.id}
                  className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition"
                >
                  <div className="flex justify-between items-start mb-2">
                    <div>
                      <h3 className="text-xl font-bold text-gray-800">{project.title}</h3>
                      <p className="text-gray-600 text-sm">{project.description}</p>
                    </div>
                    <span
                      className={`px-3 py-1 rounded-full text-sm font-medium ${
                        project.isActive
                          ? 'bg-green-100 text-green-800'
                          : 'bg-gray-100 text-gray-800'
                      }`}
                    >
                      {project.isActive ? '활성' : '비활성'}
                    </span>
                  </div>

                  <div className="mt-4 space-y-2">
                    <p className="text-sm text-gray-600">
                      총 슬롯: {project.timeSlots.length} |
                      예약 가능: {project.timeSlots.filter((s) => s.isAvailable).length} |
                      예약됨: {project.timeSlots.filter((s) => s.bookedBy).length}
                    </p>
                  </div>

                  <div className="mt-4 flex flex-wrap gap-2">
                    <button
                      onClick={() => copyLink(project.id)}
                      className="bg-blue-500 hover:bg-blue-600 text-white px-4 py-2 rounded text-sm transition"
                    >
                      링크 복사
                    </button>
                    <button
                      onClick={() => toggleProjectStatus(project.id, project.isActive)}
                      className="bg-gray-500 hover:bg-gray-600 text-white px-4 py-2 rounded text-sm transition"
                    >
                      {project.isActive ? '비활성화' : '활성화'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

