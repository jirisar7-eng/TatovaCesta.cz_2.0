import { apiFetch } from '../../../utils/apiClient';
import React, { useState, useEffect } from 'react';
import { Quiz, QuizQuestion } from '../../../types';

export const useQuizManager = () => {
  const [quizzes, setQuizzes] = useState<Quiz[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');

  // Modals
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isPreviewModalOpen, setIsPreviewModalOpen] = useState(false);
  const [selectedQuiz, setSelectedQuiz] = useState<Quiz | null>(null);

  // Interactive Quiz Preview State
  const [currentQuestionIdx, setCurrentQuestionIdx] = useState(0);
  const [selectedOptionIdx, setSelectedOptionIdx] = useState<number | null>(null);
  const [hasAnswered, setHasAnswered] = useState(false);
  const [score, setScore] = useState(0);
  const [isFinished, setIsFinished] = useState(false);

  // Form State
  const [formData, setFormData] = useState<Partial<Quiz>>({
    title: '',
    slug: '',
    category: 'Právní povědomí',
    badge: '10 Otázek',
    icon: 'ShieldCheck',
    difficulty: 'MEDIUM',
    description: '',
    recommendedStudyPath: '/studia',
    order: 0,
    status: 'PUBLISHED',
    seoTitle: '',
    seoDescription: '',
    questions: [],
  });

  const fetchQuizzes = async () => {
    setLoading(true);
    try {
      const res = await apiFetch('/api/cms/quizzes');
      if (res.ok) {
        const data = await res.json();
        setQuizzes(data);
      }
    } catch (err) {
      console.error('Chyba při načítání kvízů:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchQuizzes();
  }, []);

  const handleOpenCreate = () => {
    setFormData({
      title: '',
      slug: '',
      category: 'Právní povědomí',
      badge: '3 Otázky',
      icon: 'ShieldCheck',
      difficulty: 'MEDIUM',
      description: '',
      recommendedStudyPath: '/studia',
      order: quizzes.length + 1,
      status: 'PUBLISHED',
      seoTitle: '',
      seoDescription: '',
      questions: [
        {
          id: 'q1',
          quizId: '',
          questionText: 'Otázka 1: Jaký je základní princip...',
          options: ['Varianta A', 'Varianta B', 'Varianta C'],
          correctAnswerIndex: 0,
          explanation: 'Vysvětlení správné odpovědi podle zákona...',
          order: 1,
        },
      ],
    });
    setSelectedQuiz(null);
    setIsEditModalOpen(true);
  };

  const handleOpenEdit = (quiz: Quiz) => {
    setSelectedQuiz(quiz);
    setFormData({
      ...quiz,
      questions: (quiz.questions || []).map((q) => ({
        ...q,
        options: [...q.options],
      })),
    });
    setIsEditModalOpen(true);
  };

  const handleOpenPreview = (quiz: Quiz) => {
    setSelectedQuiz(quiz);
    setCurrentQuestionIdx(0);
    setSelectedOptionIdx(null);
    setHasAnswered(false);
    setScore(0);
    setIsFinished(false);
    setIsPreviewModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.title?.trim()) {
      alert('Vyplňte prosím název kvízu.');
      return;
    }

    if (!formData.questions || formData.questions.length === 0) {
      alert('Kvíz musí mít alespoň 1 otázku.');
      return;
    }

    const payload = {
      ...formData,
      slug:
        formData.slug?.trim() ||
        formData.title
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/(^-|-$)/g, ''),
    };

    try {
      if (selectedQuiz) {
        const res = await apiFetch(`/api/cms/quizzes/${selectedQuiz.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        if (res.ok) {
          await fetchQuizzes();
          setIsEditModalOpen(false);
        } else {
          const err = await res.json();
          alert(`Chyba: ${err.error || 'Uložení se nezdařilo'}`);
        }
      } else {
        const res = await apiFetch('/api/cms/quizzes', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        if (res.ok) {
          await fetchQuizzes();
          setIsEditModalOpen(false);
        } else {
          const err = await res.json();
          alert(`Chyba: ${err.error || 'Vytvoření se nezdařilo'}`);
        }
      }
    } catch (err) {
      console.error('Chyba při ukládání kvízu:', err);
      alert('Chyba komunikace se serverem.');
    }
  };

  const handleDelete = async (id: string, title: string) => {
    if (!confirm(`Opravdu chcete smazat kvíz "${title}" včetně všech otázek?`)) return;
    try {
      const res = await apiFetch(`/api/cms/quizzes/${id}`, { method: 'DELETE' });
      if (res.ok) {
        await fetchQuizzes();
      } else {
        alert('Nepodařilo se smazat kvíz.');
      }
    } catch (err) {
      console.error('Chyba při mazání kvízu:', err);
    }
  };

  // Question Management in Form
  const handleAddQuestion = () => {
    const questions = formData.questions || [];
    const newQ: QuizQuestion = {
      id: `q_${Date.now()}`,
      quizId: formData.id || '',
      questionText: `Nová otázka ${questions.length + 1}`,
      options: ['Možnost 1', 'Možnost 2', 'Možnost 3'],
      correctAnswerIndex: 0,
      explanation: 'Odůvodnění správné odpovědi...',
      order: questions.length + 1,
    };
    setFormData({ ...formData, questions: [...questions, newQ] });
  };

  const handleRemoveQuestion = (index: number) => {
    const questions = [...(formData.questions || [])];
    questions.splice(index, 1);
    setFormData({ ...formData, questions });
  };

  const handleUpdateQuestion = (index: number, updated: Partial<QuizQuestion>) => {
    const questions = [...(formData.questions || [])];
    questions[index] = { ...questions[index], ...updated };
    setFormData({ ...formData, questions });
  };

  const handleAddOptionToQuestion = (qIndex: number) => {
    const questions = [...(formData.questions || [])];
    const target = { ...questions[qIndex] };
    target.options = [...target.options, `Možnost ${target.options.length + 1}`];
    questions[qIndex] = target;
    setFormData({ ...formData, questions });
  };

  const handleRemoveOptionFromQuestion = (qIndex: number, optIndex: number) => {
    const questions = [...(formData.questions || [])];
    const target = { ...questions[qIndex] };
    if (target.options.length <= 2) {
      alert('Otázka musí mít alespoň 2 možnosti.');
      return;
    }
    const newOptions = [...target.options];
    newOptions.splice(optIndex, 1);
    let correct = target.correctAnswerIndex;
    if (correct >= newOptions.length) {
      correct = newOptions.length - 1;
    }
    target.options = newOptions;
    target.correctAnswerIndex = correct;
    questions[qIndex] = target;
    setFormData({ ...formData, questions });
  };

  // Filtered List
  const filteredQuizzes = quizzes.filter((q) => {
    if (statusFilter !== 'all' && q.status !== statusFilter) return false;
    if (categoryFilter !== 'all' && q.category !== categoryFilter) return false;
    if (search.trim()) {
      const s = search.toLowerCase();
      return q.title.toLowerCase().includes(s) || q.description.toLowerCase().includes(s);
    }
    return true;
  });

  return {
    loading,
    search,
    setSearch,
    statusFilter,
    setStatusFilter,
    categoryFilter,
    setCategoryFilter,
    isEditModalOpen,
    setIsEditModalOpen,
    isPreviewModalOpen,
    setIsPreviewModalOpen,
    selectedQuiz,
    currentQuestionIdx,
    setCurrentQuestionIdx,
    selectedOptionIdx,
    setSelectedOptionIdx,
    hasAnswered,
    setHasAnswered,
    score,
    setScore,
    isFinished,
    setIsFinished,
    formData,
    setFormData,
    handleOpenCreate,
    handleOpenEdit,
    handleOpenPreview,
    handleSave,
    handleDelete,
    handleAddQuestion,
    handleRemoveQuestion,
    handleUpdateQuestion,
    handleAddOptionToQuestion,
    handleRemoveOptionFromQuestion,
    filteredQuizzes,
  };
};

export type QuizManagerState = ReturnType<typeof useQuizManager>;
