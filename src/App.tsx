import { useState, useEffect, FormEvent, useRef, ChangeEvent } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Book,
  Pen,
  CheckCircle2, 
  ChevronRight, 
  Loader2, 
  RefreshCcw, 
  Trophy, 
  XCircle,
  Search,
  Sparkles,
  Camera,
  FileText,
  Video,
  Upload,
  X,
  Image as ImageIcon,
  Clock,
  Timer,
  AlertCircle,
  LogOut,
  LayoutDashboard,
  GraduationCap,
  History as HistoryIcon,
  Settings,
  ChevronLeft,
  Info,
  ArrowRight,
  Target,
  Zap
} from 'lucide-react';
import { generateQuiz } from './services/gemini';
import { Question, QuizState, Attachment, UserAnswer } from './types';

const PATTERN_TOPICS: Record<string, string[]> = {
  'General Knowledge': ['Current Affairs', 'History', 'Geography', 'Science', 'Sports', 'Politics'],
  'UPSC / Civil Services': ['Indian Polity', 'Ethics', 'Economy', 'Ancient History', 'Environment', 'International Relations'],
  'JEE / NEET (Competitive)': ['Physics', 'Chemistry', 'Biology', 'Mathematics', 'Organic Chemistry', 'Mechanics'],
  'SSC / Banking': ['Quantitative Aptitude', 'Reasoning', 'English Language', 'General Awareness', 'Banking Awareness', 'Data Interpretation'],
  'UP Police Exam': ['General Hindi', 'Numerical Ability', 'Mental Aptitude', 'General Knowledge (UP Special)', 'Reasoning', 'Law & Constitution'],
  'Delhi Police Exam': ['Reasoning', 'Numerical Ability', 'General Knowledge', 'Current Affairs', 'Computer Fundamentals', 'Delhi History & Culture'],
  'School Board Exams': ['Mathematics', 'Science', 'Social Science', 'English', 'Hindi', 'Computer Science'],
};

export default function App() {
  const [subject, setSubject] = useState('');
  const [pattern, setPattern] = useState('General Knowledge');
  const [language, setLanguage] = useState('English');
  const [quizMode, setQuizMode] = useState<'Fresh' | 'PYQ'>('Fresh');
  const [questionCount, setQuestionCount] = useState(5);
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const [state, setState] = useState<QuizState>('idle');
  const [questions, setQuestions] = useState<Question[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [userAnswers, setUserAnswers] = useState<UserAnswer[]>([]);
  const [timer, setTimer] = useState(0);
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [isAnswered, setIsAnswered] = useState(false);
  const [showQuitConfirm, setShowQuitConfirm] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showCamera, setShowCamera] = useState(false);
  
  const videoRef = useRef<HTMLVideoElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let interval: any;
    if (state === 'active' && !isAnswered) {
      interval = setInterval(() => {
        setTimer(prev => prev + 1);
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [state, isAnswered, currentIndex]);

  const handleStartQuiz = async (e: FormEvent) => {
    if (e) e.preventDefault();
    if (!subject.trim() && attachments.length === 0) {
      setError('Please enter a subject or upload a file/photo.');
      return;
    }

    setState('loading');
    setError(null);
    try {
      const quizQuestions = await generateQuiz(subject, pattern, language, questionCount, attachments, quizMode);
      setQuestions(quizQuestions);
      setCurrentIndex(0);
      setScore(0);
      setUserAnswers([]);
      setTimer(0);
      setState('active');
    } catch (err) {
      setError('Failed to generate quiz. Please try a different subject or pattern.');
      setState('idle');
    }
  };

  const startCamera = async () => {
    setShowCamera(true);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
    } catch (err) {
      setError('Could not access camera.');
      setShowCamera(false);
    }
  };

  const capturePhoto = () => {
    if (videoRef.current) {
      const canvas = document.createElement('canvas');
      canvas.width = videoRef.current.videoWidth;
      canvas.height = videoRef.current.videoHeight;
      const ctx = canvas.getContext('2d');
      ctx?.drawImage(videoRef.current, 0, 0);
      const dataUrl = canvas.toDataURL('image/jpeg');
      
      setAttachments(prev => [...prev, {
        data: dataUrl,
        mimeType: 'image/jpeg',
        name: `Photo_${new Date().getTime()}.jpg`
      }]);
      
      stopCamera();
    }
  };

  const stopCamera = () => {
    if (videoRef.current && videoRef.current.srcObject) {
      const stream = videoRef.current.srcObject as MediaStream;
      stream.getTracks().forEach(track => track.stop());
    }
    setShowCamera(false);
  };

  const handleFileUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;

    Array.from(files).forEach((file: File) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        setAttachments(prev => [...prev, {
          data: reader.result as string,
          mimeType: file.type,
          name: file.name
        }]);
      };
      reader.readAsDataURL(file);
    });
  };

  const removeAttachment = (index: number) => {
    setAttachments(prev => prev.filter((_, i) => i !== index));
  };

  const handleOptionSelect = (option: string) => {
    if (isAnswered) return;
    const currentQuestion = questions[currentIndex];
    const isCorrect = option === currentQuestion.correctAnswer;
    
    setSelectedOption(option);
    setIsAnswered(true);
    
    const answer: UserAnswer = {
      questionId: currentQuestion.id,
      selectedOption: option,
      isCorrect,
      timeTaken: timer
    };
    
    setUserAnswers(prev => [...prev, answer]);
    
    if (isCorrect) {
      setScore(prev => prev + 1);
    }
  };

  const handleNext = () => {
    if (currentIndex < questions.length - 1) {
      setCurrentIndex(prev => prev + 1);
      setSelectedOption(null);
      setIsAnswered(false);
      setTimer(0);
    } else {
      setState('finished');
    }
  };

  const handleQuit = () => {
    setShowQuitConfirm(true);
  };

  const confirmQuit = () => {
    setShowQuitConfirm(false);
    setState('finished');
  };

  const resetQuiz = () => {
    setSubject('');
    setPattern('General Knowledge');
    setLanguage('English');
    setQuestionCount(5);
    setAttachments([]);
    setState('idle');
    setQuestions([]);
    setCurrentIndex(0);
    setScore(0);
    setUserAnswers([]);
    setTimer(0);
    setSelectedOption(null);
    setIsAnswered(false);
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans selection:bg-indigo-100">
      <header className="max-w-4xl mx-auto px-6 py-8 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-white border border-slate-200 rounded-xl flex items-center justify-center shadow-sm relative overflow-hidden">
            <Book className="text-slate-900 w-6 h-6 absolute -left-1 -top-1 opacity-5" />
            <div className="relative z-10 flex items-center justify-center">
              <Book className="text-slate-900 w-5 h-5" />
              <Pen className="text-slate-900 w-3 h-3 absolute -right-1 -bottom-1 drop-shadow-sm" />
            </div>
          </div>
          <h1 className="text-xl font-black tracking-tighter text-slate-900">SSCIQ</h1>
        </div>
        {state !== 'idle' && (
          <button 
            onClick={resetQuiz}
            className="text-xs font-bold text-slate-500 hover:text-indigo-600 transition-colors flex items-center gap-2 uppercase tracking-wider"
          >
            <RefreshCcw className="w-3.5 h-3.5" />
            New Quiz
          </button>
        )}
      </header>

      <main className="max-w-2xl mx-auto px-6 pb-24">
        <AnimatePresence mode="wait">
          {state === 'idle' && (
            <motion.div
              key="idle"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="space-y-8"
            >
              <div className="space-y-4 text-center">
                <h2 className="text-4xl md:text-5xl font-black tracking-tight text-slate-900">
                  Master any <span className="text-indigo-600">Exam</span>
                </h2>
                <p className="text-base md:text-lg text-slate-500 max-w-md mx-auto font-medium">
                  Generate quizzes from text, photos, PDFs, or videos.
                </p>
              </div>

              <form onSubmit={handleStartQuiz} className="space-y-6">
                <div className="space-y-4">
                  <div className="relative group">
                    <div className="absolute inset-y-0 left-5 flex items-center pointer-events-none">
                      <Search className="w-5 h-5 text-slate-400 group-focus-within:text-indigo-500 transition-colors" />
                    </div>
                    <input
                      type="text"
                      value={subject}
                      onChange={(e) => setSubject(e.target.value)}
                      placeholder="Subject or Topic (Optional if file uploaded)"
                      className="w-full pl-14 pr-6 py-5 bg-white border border-slate-200 rounded-2xl shadow-sm focus:ring-4 focus:ring-indigo-50/50 focus:border-indigo-500 outline-none transition-all text-lg font-medium"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <button
                      type="button"
                      onClick={startCamera}
                      className="flex items-center justify-center gap-2 p-4 bg-white border border-gray-200 rounded-xl hover:bg-gray-50 transition-all font-semibold text-gray-600"
                    >
                      <Camera className="w-5 h-5 text-indigo-600" />
                      Take Photo
                    </button>
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="flex items-center justify-center gap-2 p-4 bg-white border border-gray-200 rounded-xl hover:bg-gray-50 transition-all font-semibold text-gray-600"
                    >
                      <Upload className="w-5 h-5 text-indigo-600" />
                      Upload File
                    </button>
                    <input 
                      type="file" 
                      ref={fileInputRef} 
                      className="hidden" 
                      multiple 
                      accept="image/*,application/pdf,video/*"
                      onChange={handleFileUpload}
                    />
                  </div>

                  {attachments.length > 0 && (
                    <div className="flex flex-wrap gap-2 p-4 bg-white border border-gray-100 rounded-xl">
                      {attachments.map((att, idx) => (
                        <div key={idx} className="flex items-center gap-2 px-3 py-2 bg-indigo-50 text-indigo-700 rounded-lg text-xs font-bold">
                          {att.mimeType.startsWith('image/') && <ImageIcon className="w-3 h-3" />}
                          {att.mimeType === 'application/pdf' && <FileText className="w-3 h-3" />}
                          {att.mimeType.startsWith('video/') && <Video className="w-3 h-3" />}
                          <span className="truncate max-w-[100px]">{att.name}</span>
                          <button type="button" onClick={() => removeAttachment(idx)}>
                            <X className="w-3 h-3 hover:text-rose-500" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <label className="text-sm font-bold text-gray-400 uppercase tracking-wider ml-1">Exam Pattern</label>
                      <select 
                        value={pattern}
                        onChange={(e) => setPattern(e.target.value)}
                        className="w-full p-4 bg-white border border-gray-200 rounded-xl shadow-sm focus:ring-4 focus:ring-indigo-50/50 focus:border-indigo-500 outline-none transition-all font-medium"
                      >
                        <option value="General Knowledge">General Knowledge</option>
                        <option value="UPSC / Civil Services">UPSC / Civil Services</option>
                        <option value="JEE / NEET (Competitive)">JEE / NEET (Competitive)</option>
                        <option value="SSC / Banking">SSC / Banking</option>
                        <option value="UP Police Exam">UP Police Exam</option>
                        <option value="Delhi Police Exam">Delhi Police Exam</option>
                        <option value="School Board Exams">School Board Exams</option>
                        <option value="Custom Pattern">Custom Pattern...</option>
                      </select>
                      {pattern === 'Custom Pattern' && (
                        <input 
                          type="text"
                          placeholder="Describe pattern (e.g. Multiple choice, hard difficulty)"
                          className="w-full mt-2 p-3 bg-white border border-gray-200 rounded-xl text-sm outline-none focus:border-indigo-500"
                          onChange={(e) => setPattern(e.target.value)}
                        />
                      )}
                    </div>

                    <div className="space-y-2">
                      <label className="text-sm font-bold text-gray-400 uppercase tracking-wider ml-1">Quiz Mode</label>
                      <div className="flex bg-gray-100 p-1 rounded-xl">
                        <button
                          type="button"
                          onClick={() => setQuizMode('Fresh')}
                          className={`flex-1 py-3 rounded-lg text-sm font-bold transition-all ${quizMode === 'Fresh' ? 'bg-white text-indigo-600 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}
                        >
                          Fresh Practice
                        </button>
                        <button
                          type="button"
                          onClick={() => setQuizMode('PYQ')}
                          className={`flex-1 py-3 rounded-lg text-sm font-bold transition-all ${quizMode === 'PYQ' ? 'bg-white text-indigo-600 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}
                        >
                          PYQ Style
                        </button>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="text-sm font-bold text-gray-400 uppercase tracking-wider ml-1">Language</label>
                    <select 
                      value={language}
                      onChange={(e) => setLanguage(e.target.value)}
                      className="w-full p-4 bg-white border border-gray-200 rounded-xl shadow-sm focus:ring-4 focus:ring-indigo-50/50 focus:border-indigo-500 outline-none transition-all font-medium"
                    >
                      <option value="English">English</option>
                      <option value="Hindi">Hindi (हिन्दी)</option>
                      <option value="Spanish">Spanish (Español)</option>
                      <option value="French">French (Français)</option>
                      <option value="German">German (Deutsch)</option>
                      <option value="Other">Other Language...</option>
                    </select>
                    {language === 'Other' && (
                      <input 
                        type="text"
                        placeholder="Enter language name"
                        className="w-full mt-2 p-3 bg-white border border-gray-200 rounded-xl text-sm outline-none focus:border-indigo-500"
                        onChange={(e) => setLanguage(e.target.value)}
                      />
                    )}
                  </div>

                  <div className="space-y-4 p-6 bg-white border border-gray-100 rounded-2xl">
                    <div className="flex items-center justify-between">
                      <label className="text-sm font-bold text-gray-400 uppercase tracking-wider">Number of Questions</label>
                      <div className="relative">
                        <input 
                          type="number"
                          min="1"
                          max="200"
                          value={questionCount}
                          onChange={(e) => setQuestionCount(Math.min(200, Math.max(1, parseInt(e.target.value) || 1)))}
                          className="w-24 px-3 py-2 bg-indigo-50 text-indigo-600 rounded-lg font-bold text-center outline-none focus:ring-2 focus:ring-indigo-500 border border-indigo-100"
                        />
                      </div>
                    </div>
                    <p className="text-[10px] font-bold text-gray-300 uppercase tracking-widest text-center">
                      Enter between 1 and 200 questions
                    </p>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={!subject.trim() && attachments.length === 0}
                  className="w-full py-5 bg-indigo-600 text-white rounded-2xl font-bold text-xl hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all flex items-center justify-center gap-3 shadow-xl shadow-indigo-200"
                >
                  Generate AI Quiz
                  <Sparkles className="w-6 h-6" />
                </button>
              </form>

              {error && (
                <p className="text-red-500 text-center text-sm font-medium">{error}</p>
              )}

              <div className="pt-8 space-y-4">
                <p className="text-xs font-bold text-gray-400 uppercase tracking-widest text-center">
                  {PATTERN_TOPICS[pattern] ? `Topics for ${pattern}` : 'Popular Subjects'}
                </p>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                  {(PATTERN_TOPICS[pattern] || ['Space Exploration', 'Ancient Egypt', 'Web Development', 'Modern Art', 'World War II', 'Biology']).map((topic) => (
                    <button
                      key={topic}
                      type="button"
                      onClick={() => {
                        setSubject(topic);
                      }}
                      className={`p-4 bg-white border rounded-xl text-sm font-medium transition-all text-left shadow-sm
                        ${subject === topic ? 'border-indigo-500 bg-indigo-50 text-indigo-600 ring-2 ring-indigo-100' : 'border-gray-100 text-gray-600 hover:border-indigo-200 hover:bg-indigo-50/30 hover:text-indigo-600'}
                      `}
                    >
                      {topic}
                    </button>
                  ))}
                </div>
              </div>
            </motion.div>
          )}

          {state === 'loading' && (
            <motion.div
              key="loading"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex flex-col items-center justify-center py-20 space-y-6"
            >
              <div className="relative">
                <div className="w-20 h-20 border-4 border-indigo-100 rounded-full"></div>
                <div className="w-20 h-20 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin absolute top-0"></div>
              </div>
              <div className="text-center space-y-2">
                <h3 className="text-xl font-bold">Generating your quiz...</h3>
                <p className="text-gray-500">AI is researching "{subject}" and crafting questions.</p>
              </div>
            </motion.div>
          )}

          {state === 'active' && questions.length > 0 && (
            <motion.div
              key="active"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              className="space-y-8"
            >
              <div className="flex items-center justify-between">
                <div className="space-y-1">
                  <p className="text-xs font-bold uppercase tracking-widest text-indigo-600">Question {currentIndex + 1} of {questions.length}</p>
                  <h3 className="text-lg font-semibold text-gray-500 truncate max-w-[200px] md:max-w-xs">{subject}</h3>
                </div>
                <div className="flex items-center gap-4">
                  <div className="flex items-center gap-2 px-3 py-1.5 bg-amber-50 text-amber-700 rounded-full text-sm font-bold border border-amber-100">
                    <Timer className="w-4 h-4" />
                    {timer}s
                  </div>
                  <button 
                    onClick={handleQuit}
                    className="p-2 text-gray-400 hover:text-rose-500 transition-colors"
                    title="Quit Quiz"
                  >
                    <LogOut className="w-5 h-5" />
                  </button>
                </div>
              </div>

              <div className="bg-white p-6 md:p-8 rounded-2xl shadow-sm border border-slate-200 space-y-6">
                <div className="space-y-3">
                  <h2 className="text-base md:text-lg font-bold leading-relaxed text-slate-800">
                    {questions[currentIndex].question}
                  </h2>
                  <h2 className="text-base md:text-lg font-medium leading-relaxed text-slate-600">
                    {questions[currentIndex].questionHindi}
                  </h2>
                </div>

                <div className="grid gap-3">
                  {questions[currentIndex].options.map((option, idx) => {
                    const isCorrect = option === questions[currentIndex].correctAnswer;
                    const isSelected = selectedOption === option;
                    
                    let variant = "default";
                    if (isAnswered) {
                      if (isCorrect) variant = "correct";
                      else if (isSelected) variant = "wrong";
                      else variant = "dimmed";
                    }

                    return (
                      <button
                        key={option}
                        onClick={() => handleOptionSelect(option)}
                        disabled={isAnswered}
                        className={`
                          w-full p-4 text-left rounded-xl border-2 transition-all flex items-center justify-between group
                          ${variant === 'default' ? 'border-slate-100 hover:border-indigo-200 hover:bg-slate-50' : ''}
                          ${variant === 'correct' ? 'border-emerald-500 bg-emerald-50 text-emerald-900' : ''}
                          ${variant === 'wrong' ? 'border-rose-500 bg-rose-50 text-rose-900' : ''}
                          ${variant === 'dimmed' ? 'border-slate-50 bg-slate-50 text-slate-400 opacity-50' : ''}
                        `}
                      >
                        <div className="flex flex-col">
                          <span className="font-semibold text-base">{option}</span>
                          <span className={`text-sm ${variant === 'dimmed' ? 'text-slate-400' : 'text-slate-500'}`}>
                            {questions[currentIndex].optionsHindi[idx]}
                          </span>
                        </div>
                        {variant === 'correct' && <CheckCircle2 className="w-5 h-5 text-emerald-600" />}
                        {variant === 'wrong' && <XCircle className="w-5 h-5 text-rose-600" />}
                      </button>
                    );
                  })}
                </div>

                <AnimatePresence>
                  {isAnswered && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      className="pt-6 border-t border-gray-100 space-y-4"
                    >
                      <div className="p-4 bg-indigo-50 rounded-xl">
                        <p className="text-sm text-indigo-900 leading-relaxed">
                          <span className="font-bold">Explanation:</span> {questions[currentIndex].explanation}
                        </p>
                      </div>
                      <button
                        onClick={handleNext}
                        className="w-full py-4 bg-gray-900 text-white rounded-xl font-bold hover:bg-gray-800 transition-all flex items-center justify-center gap-2"
                      >
                        {currentIndex === questions.length - 1 ? 'See Results' : 'Next Question'}
                        <ChevronRight className="w-5 h-5" />
                      </button>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </motion.div>
          )}

          {state === 'finished' && (
            <motion.div
              key="finished"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="text-center space-y-8 py-12"
            >
              <div className="relative inline-block">
                <div className="w-32 h-32 bg-indigo-100 rounded-full flex items-center justify-center mx-auto">
                  <Trophy className="w-16 h-16 text-indigo-600" />
                </div>
                <motion.div 
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ delay: 0.3 }}
                  className="absolute -top-2 -right-2 bg-emerald-500 text-white p-2 rounded-full shadow-lg"
                >
                  <CheckCircle2 className="w-6 h-6" />
                </motion.div>
              </div>

              <div className="space-y-2">
                <h2 className="text-4xl font-black">Quiz Result</h2>
                <p className="text-gray-500 text-lg">Subject: {subject || 'Mixed Content'}</p>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
                  <div className="text-3xl font-black text-indigo-600 mb-1">{score}</div>
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Correct</p>
                </div>
                <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
                  <div className="text-3xl font-black text-rose-500 mb-1">{userAnswers.length - score}</div>
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Incorrect</p>
                </div>
                <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
                  <div className="text-3xl font-black text-amber-500 mb-1">{questions.length - userAnswers.length}</div>
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Skipped</p>
                </div>
                <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
                  <div className="text-3xl font-black text-emerald-500 mb-1">
                    {Math.round((score / (userAnswers.length || 1)) * 100)}%
                  </div>
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Accuracy</p>
                </div>
              </div>

              <div className="space-y-4 text-left">
                <h3 className="text-lg font-bold px-2">Question Review</h3>
                <div className="space-y-4">
                  {questions.map((q, idx) => {
                    const answer = userAnswers.find(a => a.questionId === q.id);
                    return (
                      <div key={q.id} className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm space-y-4">
                        <div className="flex items-start justify-between gap-4">
                          <div className="flex flex-col gap-1">
                            <h4 className="font-bold text-slate-900 leading-tight text-sm">
                              <span className="text-indigo-600 mr-2">{idx + 1}.</span>
                              {q.question}
                            </h4>
                            <h4 className="font-medium text-slate-600 leading-tight text-sm ml-6">
                              {q.questionHindi}
                            </h4>
                          </div>
                          {answer ? (
                            answer.isCorrect ? (
                              <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0" />
                            ) : (
                              <XCircle className="w-5 h-5 text-rose-500 shrink-0" />
                            )
                          ) : (
                            <AlertCircle className="w-5 h-5 text-amber-500 shrink-0" />
                          )}
                        </div>
                        
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-sm">
                          <div className={`p-3 rounded-xl border ${answer?.isCorrect ? 'bg-emerald-50 border-emerald-100 text-emerald-900' : 'bg-gray-50 border-gray-100 text-gray-500'}`}>
                            <span className="font-bold block text-[10px] uppercase mb-1">Correct Answer</span>
                            {q.correctAnswer}
                          </div>
                          {answer && !answer.isCorrect && (
                            <div className="p-3 rounded-xl border bg-rose-50 border-rose-100 text-rose-900">
                              <span className="font-bold block text-[10px] uppercase mb-1">Your Answer</span>
                              {answer.selectedOption}
                            </div>
                          )}
                        </div>
                        
                        <div className="flex items-center gap-4 text-[10px] font-bold text-gray-400 uppercase tracking-widest">
                          <div className="flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            Time: {answer?.timeTaken || 0}s
                          </div>
                          <div className="flex items-center gap-1 bg-gray-50 px-2 py-0.5 rounded text-indigo-600">
                            Topic: {q.topic}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-4 justify-center pt-8">
                <button
                  onClick={resetQuiz}
                  className="px-8 py-4 bg-indigo-600 text-white rounded-xl font-bold hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-200"
                >
                  New Quiz
                </button>
                <button
                  onClick={() => {
                    setState('loading');
                    handleStartQuiz({ preventDefault: () => {} } as any);
                  }}
                  className="px-8 py-4 bg-white border border-gray-200 text-gray-700 rounded-xl font-bold hover:bg-gray-50 transition-all"
                >
                  Retake Quiz
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {showQuitConfirm && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-[60] flex items-center justify-center p-6">
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white rounded-2xl p-8 max-w-sm w-full shadow-2xl space-y-6"
          >
            <div className="w-16 h-16 bg-rose-50 rounded-full flex items-center justify-center mx-auto">
              <AlertCircle className="w-8 h-8 text-rose-500" />
            </div>
            <div className="text-center space-y-2">
              <h3 className="text-xl font-bold text-slate-900">Quit Quiz?</h3>
              <p className="text-slate-500">Are you sure you want to quit? Your current progress will be lost.</p>
            </div>
            <div className="flex gap-3">
              <button 
                onClick={() => setShowQuitConfirm(false)}
                className="flex-1 py-3 bg-slate-100 text-slate-600 rounded-xl font-bold hover:bg-slate-200 transition-all"
              >
                Cancel
              </button>
              <button 
                onClick={confirmQuit}
                className="flex-1 py-3 bg-rose-500 text-white rounded-xl font-bold hover:bg-rose-600 transition-all"
              >
                Quit
              </button>
            </div>
          </motion.div>
        </div>
      )}

      {showCamera && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="fixed inset-0 bg-black z-50 flex flex-col"
        >
          <div className="flex justify-end p-6">
            <button onClick={stopCamera} className="text-white p-2 bg-white/10 rounded-full">
              <X className="w-8 h-8" />
            </button>
          </div>
          <div className="flex-1 flex items-center justify-center overflow-hidden">
            <video ref={videoRef} autoPlay playsInline className="max-h-full max-w-full object-contain" />
          </div>
          <div className="p-12 flex justify-center">
            <button 
              onClick={capturePhoto}
              className="w-20 h-20 bg-white rounded-full border-8 border-white/20 shadow-2xl flex items-center justify-center active:scale-95 transition-all"
            >
              <div className="w-14 h-14 border-4 border-black rounded-full" />
            </button>
          </div>
        </motion.div>
      )}

      <footer className="fixed bottom-0 left-0 right-0 py-6 px-6 bg-white/80 backdrop-blur-md border-t border-gray-100">
        <div className="max-w-4xl mx-auto flex items-center justify-between text-xs font-medium text-gray-400">
          <div className="flex items-center gap-2">
            <Book className="w-3 h-3" />
            <span>Powered by Gemini AI</span>
          </div>
          <div>© 2026 SSCIQ</div>
        </div>
      </footer>
    </div>
  );
}
