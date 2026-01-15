
import React, { useState, useEffect, useMemo } from 'react';
import { Distance, Method, TrainingPlan, TrainingDay } from './types';
import { generatePlan } from './services/geminiService';

const STORAGE_KEY = 'runner_camp_saved_plan';

const QUOTES = [
  "路就在脚下，只要你迈出第一步。",
  "不是因为有希望才去坚持，而是因为坚持了才有希望。",
  "每一个终点，都是下一个起点。",
  "你的汗水，是身体最美的勋章。",
  "跑得慢不丢人，不去跑才丢人。",
  "跑步，是与自己灵魂的对话。",
  "伟大的成就来自于不懈的坚持。",
  "今天的一小步，是明天的一大步。"
];

type TabType = 'home' | 'profile';

const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<TabType>('home');
  const [showGenerator, setShowGenerator] = useState(false);
  const [showCalendarModal, setShowCalendarModal] = useState(false);
  const [genStep, setGenStep] = useState(1);
  const [distance, setDistance] = useState<Distance>(Distance.HALF_MARATHON);
  const [targetTime, setTargetTime] = useState('1:50:00');
  const [method, setMethod] = useState<Method>(Method.HANSONS);
  const [loading, setLoading] = useState(false);
  const [plan, setPlan] = useState<TrainingPlan | null>(null);
  const [tempPlan, setTempPlan] = useState<TrainingPlan | null>(null);
  const [selectedDay, setSelectedDay] = useState<{ weekIndex: number, day: TrainingDay } | null>(null);
  const [randomQuote] = useState(() => QUOTES[Math.floor(Math.random() * QUOTES.length)]);

  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        setPlan(parsed);
      } catch (e) {
        console.error("Failed to load saved plan", e);
      }
    }
  }, []);

  const scheduleInfo = useMemo(() => {
    if (!plan || !plan.startDate) return { today: null, tomorrow: null, dayIndex: 0 };
    
    const start = new Date(plan.startDate);
    start.setHours(0, 0, 0, 0);
    const todayDate = new Date();
    todayDate.setHours(0, 0, 0, 0);
    
    const diffTime = todayDate.getTime() - start.getTime();
    const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
    
    const allDays: TrainingDay[] = plan.weeks.flatMap(w => w.days);
    
    return {
      today: allDays[diffDays] || null,
      tomorrow: allDays[diffDays + 1] || null,
      dayIndex: diffDays + 1
    };
  }, [plan]);

  const handleGenerate = async () => {
    setLoading(true);
    try {
      const generatedPlan = await generatePlan(distance, targetTime, method);
      setTempPlan(generatedPlan);
      setGenStep(3);
    } catch (error) {
      alert('生成课表失败，请稍后重试。');
    } finally {
      setLoading(false);
    }
  };

  const finalizePlan = () => {
    if (tempPlan) {
      const planWithDate = { ...tempPlan, startDate: new Date().toISOString() };
      setPlan(planWithDate);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(planWithDate));
      setShowGenerator(false);
      setGenStep(1);
      setTempPlan(null);
      setActiveTab('home');
    }
  };

  const getDayColor = (type: string) => {
    if (type.includes('休息')) return 'bg-gray-100 text-gray-400';
    if (type.includes('强度') || type.includes('间歇') || type.includes('速度')) return 'bg-red-50 text-red-500 border-red-100';
    if (type.includes('长距离')) return 'bg-orange-50 text-orange-600 border-orange-100';
    return 'bg-green-50 text-green-600 border-green-100';
  };

  const renderDashboard = () => (
    <div className="space-y-6 animate-fade-in pb-10 px-8 pt-4">
      <div className="space-y-4">
        {!plan ? (
          <div className="bg-white rounded-[2.5rem] p-12 shadow-sm border border-gray-100 text-center space-y-6 transition-all hover:shadow-md">
            <div className="text-7xl mb-4 animate-bounce">🏃‍♂️</div>
            <p className="text-gray-600 font-bold italic leading-relaxed text-xl px-2">"{randomQuote}"</p>
            <div className="pt-4">
              <p className="text-gray-300 text-[10px] uppercase tracking-[0.2em] font-black">Ready to start?</p>
              <button 
                onClick={() => setShowGenerator(true)}
                className="mt-4 bg-orange-500 text-white px-8 py-3 rounded-2xl font-black shadow-xl shadow-orange-100 active:scale-95 transition-all"
              >
                开启我的第一个计划
              </button>
            </div>
          </div>
        ) : (
          <>
            <div className="bg-white rounded-[2.5rem] p-7 shadow-sm border border-gray-50 relative overflow-hidden group">
              <div className="absolute top-0 right-0 w-40 h-40 bg-orange-500/5 rounded-full -mr-20 -mt-20 transition-transform duration-700 group-hover:scale-125"></div>
              <div className="flex justify-between items-center relative z-10 mb-5">
                <span className="text-[10px] font-black text-orange-600 uppercase tracking-widest bg-orange-100/50 px-3 py-1 rounded-full">Today · DAY {scheduleInfo.dayIndex}</span>
                <span className="text-[10px] text-gray-400 font-mono font-bold">{new Date().toLocaleDateString('zh-CN', { month: 'long', day: 'numeric' })}</span>
              </div>
              <h3 className="text-4xl font-black text-gray-900 relative z-10 tracking-tight">{scheduleInfo.today?.type || '今日休息'}</h3>
              <p className="text-gray-500 text-sm mt-3 relative z-10 leading-relaxed font-medium italic">
                "{scheduleInfo.today?.description || '今天好好休息，为明天的挑战储备体力。'}"
              </p>
              <div className="flex gap-4 mt-8 relative z-10">
                <div className="flex-1 bg-gray-50 rounded-2xl p-4 border border-gray-100">
                  <span className="text-[10px] text-gray-400 block uppercase font-black tracking-tighter mb-1">建议配速</span>
                  <span className="font-mono font-black text-gray-800 text-xl">{scheduleInfo.today?.pace || '--'}</span>
                </div>
                <div className="flex-1 bg-gray-50 rounded-2xl p-4 border border-gray-100">
                  <span className="text-[10px] text-gray-400 block uppercase font-black tracking-tighter mb-1">建议距离</span>
                  <span className="font-mono font-black text-gray-800 text-xl">{scheduleInfo.today?.distance || '--'}</span>
                </div>
              </div>
            </div>

            <div className="bg-gray-900 rounded-[2.2rem] p-6 shadow-xl text-white flex items-center gap-5 group active:scale-[0.98] transition-all overflow-hidden relative">
              <div className="absolute right-0 top-0 bottom-0 w-24 bg-gradient-to-l from-white/5 to-transparent pointer-events-none"></div>
              <div className="w-14 h-14 bg-white/10 rounded-2xl flex items-center justify-center text-xs font-black text-orange-400 border border-white/5">明</div>
              <div className="flex-grow">
                <div className="text-[10px] opacity-40 uppercase font-black tracking-[0.2em] mb-1">Tomorrow Preview</div>
                <div className="font-black text-xl tracking-tight">{scheduleInfo.tomorrow?.type || '休息日'} · {scheduleInfo.tomorrow?.distance || '放松'}</div>
              </div>
              <svg className="w-6 h-6 opacity-20 group-hover:opacity-100 group-hover:translate-x-1 transition-all" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M9 5l7 7-7 7" /></svg>
            </div>
          </>
        )}
      </div>

      <div className="pt-10 text-center">
         <p className="text-[10px] text-gray-300 font-black uppercase tracking-[0.4em] mb-4">Motto of the Day</p>
         <p className="text-gray-400 text-sm font-medium leading-relaxed italic px-6">
           "{plan ? randomQuote : "准备好了吗？点击下方加号开始训练之旅。"}"
         </p>
      </div>
    </div>
  );

  const renderProfileView = () => (
    <div className="space-y-6 animate-fade-in px-8 pt-4 pb-10">
      <div className="bg-white rounded-[2.5rem] p-10 shadow-sm text-center border border-gray-50 relative overflow-hidden">
        <div className="absolute top-0 left-0 w-full h-36 bg-orange-500 -z-0"></div>
        <div className="relative z-10 pt-6">
          <div className="w-32 h-32 bg-white rounded-[2.5rem] mx-auto shadow-2xl flex items-center justify-center text-5xl mb-6 border-[10px] border-white group transition-transform hover:rotate-6">🏃</div>
          <h3 className="text-3xl font-black text-gray-900 tracking-tight">精英跑者</h3>
          <p className="text-orange-500 text-xs font-black uppercase tracking-widest mt-2 bg-orange-50 inline-block px-4 py-1.5 rounded-full">Elite Status Active</p>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-5">
        <div className="bg-white rounded-[2.2rem] p-7 shadow-sm border border-gray-50 group hover:border-orange-200 transition-all">
          <span className="text-5xl font-black text-gray-900 group-hover:text-orange-500 transition-colors">128</span>
          <span className="text-[10px] text-gray-400 block font-black uppercase tracking-widest mt-3">累计里程 (KM)</span>
        </div>
        <div className="bg-white rounded-[2.2rem] p-7 shadow-sm border border-gray-50 group hover:border-orange-200 transition-all">
          <span className="text-5xl font-black text-gray-900 group-hover:text-orange-500 transition-colors">8</span>
          <span className="text-[10px] text-gray-400 block font-black uppercase tracking-widest mt-3">训练天数</span>
        </div>
      </div>

      <div className="bg-white rounded-[2.2rem] p-3 shadow-sm border border-gray-50">
        <button 
          onClick={() => {
            if(window.confirm('确定要清除所有本地数据并重置吗？这将无法撤销。')) {
              localStorage.removeItem(STORAGE_KEY);
              window.location.reload();
            }
          }}
          className="w-full py-6 text-red-500 font-black text-sm flex items-center justify-center gap-3 hover:bg-red-50 rounded-[1.8rem] transition-all"
        >
          <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
          清除所有数据
        </button>
      </div>
    </div>
  );

  return (
    <div className="max-w-md mx-auto min-h-screen bg-gray-50 flex flex-col relative overflow-x-hidden selection:bg-orange-100">
      <header className="px-8 pt-12 pb-8 flex justify-between items-end">
        <div>
          <h1 className="text-5xl font-black text-gray-900 tracking-tighter leading-none italic cursor-pointer" onClick={() => setActiveTab('home')}>RUNNER</h1>
          <p className="text-gray-300 text-xs font-black uppercase tracking-[0.3em] mt-2">Professional Camp</p>
        </div>
        <div className="flex gap-2">
           <div className="w-1.5 h-8 bg-orange-500 rounded-full"></div>
           <div className="w-1.5 h-8 bg-gray-200 rounded-full"></div>
           <div className="w-1.5 h-8 bg-gray-200 rounded-full"></div>
        </div>
      </header>

      <main className="flex-grow pb-36">
        {activeTab === 'home' && renderDashboard()}
        {activeTab === 'profile' && renderProfileView()}
      </main>

      <nav className="fixed bottom-0 left-0 right-0 max-w-md mx-auto bg-white/90 backdrop-blur-3xl border-t border-gray-100 px-2 py-4 flex justify-around items-center z-40 shadow-[0_-15px_50px_rgba(0,0,0,0.05)] rounded-t-[3rem]">
        <button 
          onClick={() => { setActiveTab('home'); setShowCalendarModal(false); setShowGenerator(false); }}
          className={`flex flex-col items-center gap-1.5 transition-all active:scale-90 flex-1 py-2 ${activeTab === 'home' ? 'text-orange-500' : 'text-gray-300 hover:text-gray-400'}`}
        >
          <svg className="w-7 h-7" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={activeTab === 'home' ? 2.5 : 2}><path strokeLinecap="round" strokeLinejoin="round" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" /></svg>
          <span className="text-[10px] font-black uppercase tracking-widest">首页</span>
        </button>

        <button 
          onClick={() => setShowGenerator(true)}
          className={`flex flex-col items-center gap-1.5 transition-all active:scale-90 flex-1 py-2 ${showGenerator ? 'text-orange-500' : 'text-gray-300 hover:text-gray-400'}`}
        >
          <svg className="w-7 h-7" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={showGenerator ? 2.5 : 2}><path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" /></svg>
          <span className="text-[10px] font-black uppercase tracking-widest">计划</span>
        </button>

        <button 
          onClick={() => {
              if (plan) {
                  setShowCalendarModal(true);
              } else {
                  alert("请先创建训练计划。");
              }
          }}
          className={`flex flex-col items-center gap-1.5 transition-all active:scale-90 flex-1 py-2 ${showCalendarModal ? 'text-orange-500' : 'text-gray-300 hover:text-gray-400'}`}
        >
          <svg className="w-7 h-7" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={showCalendarModal ? 2.5 : 2}><path strokeLinecap="round" strokeLinejoin="round" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
          <span className="text-[10px] font-black uppercase tracking-widest">日历</span>
        </button>

        <button 
          onClick={() => { setActiveTab('profile'); setShowCalendarModal(false); setShowGenerator(false); }}
          className={`flex flex-col items-center gap-1.5 transition-all active:scale-90 flex-1 py-2 ${activeTab === 'profile' ? 'text-orange-500' : 'text-gray-300 hover:text-gray-400'}`}
        >
          <svg className="w-7 h-7" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={activeTab === 'profile' ? 2.5 : 2}><path strokeLinecap="round" strokeLinejoin="round" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" /></svg>
          <span className="text-[10px] font-black uppercase tracking-widest">我的</span>
        </button>
      </nav>

      {/* Calendar Full Modal */}
      {showCalendarModal && plan && (
        <div className="fixed inset-0 z-[70] flex flex-col bg-gray-50 animate-slide-up">
          <header className="px-8 pt-14 pb-8 flex justify-between items-center">
            <div>
              <h2 className="text-4xl font-black text-gray-900 tracking-tighter italic">TRAINING SCHEDULE</h2>
              <p className="text-gray-400 text-xs font-black uppercase tracking-widest mt-1">{plan.distance} | {plan.targetTime}</p>
            </div>
            <button onClick={() => setShowCalendarModal(false)} className="w-12 h-12 bg-white rounded-2xl shadow-sm border border-gray-100 flex items-center justify-center active:scale-90 transition-all">
              <svg className="w-6 h-6 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M6 18L18 6M6 6l12 12" /></svg>
            </button>
          </header>

          <div className="flex-grow px-8 pb-12 overflow-y-auto space-y-8">
            <div className="bg-white rounded-[2.5rem] p-8 shadow-sm border border-gray-50">
              <div className="space-y-8">
                {plan.weeks.map((week, wIdx) => (
                  <div key={wIdx}>
                    <div className="text-[10px] text-gray-300 mb-3 font-black uppercase tracking-[0.2em] flex items-center gap-2">
                      <span className="w-4 h-[2px] bg-gray-100"></span>
                      Week {week.weekNumber}
                    </div>
                    <div className="grid grid-cols-7 gap-3">
                      {week.days.map((day, dIdx) => {
                        const isToday = wIdx * 7 + dIdx + 1 === scheduleInfo.dayIndex;
                        return (
                          <button 
                            key={dIdx}
                            onClick={() => setSelectedDay({ weekIndex: week.weekNumber, day })}
                            className={`aspect-square rounded-[1.2rem] flex flex-col items-center justify-center p-1 border-2 transition-all active:scale-90 relative ${getDayColor(day.type)} ${isToday ? 'border-orange-500 shadow-lg shadow-orange-100' : 'border-transparent'}`}
                          >
                            <span className="text-[10px] font-black line-clamp-1">{day.type.substring(0,2)}</span>
                            {isToday && <div className="absolute -top-1.5 -right-1.5 w-4 h-4 bg-orange-500 border-2 border-white rounded-full"></div>}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
          <footer className="p-8 bg-white border-t border-gray-100 text-center rounded-t-[3rem]">
             <p className="text-[10px] text-gray-300 font-black uppercase tracking-[0.2em]">Training Calendar Visualizer</p>
          </footer>
        </div>
      )}

      {showGenerator && (
        <div className="fixed inset-0 z-[60] flex flex-col bg-gray-50 animate-slide-up">
          <header className="px-8 pt-14 pb-8 flex justify-between items-center">
            <h2 className="text-4xl font-black text-gray-900 tracking-tighter italic">{genStep === 1 ? 'NEW PLAN' : genStep === 2 ? 'METHODS' : 'REVIEW'}</h2>
            <button onClick={() => { setShowGenerator(false); setGenStep(1); setTempPlan(null); }} className="w-12 h-12 bg-white rounded-2xl shadow-sm border border-gray-100 flex items-center justify-center active:scale-90 transition-all">
              <svg className="w-6 h-6 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M6 18L18 6M6 6l12 12" /></svg>
            </button>
          </header>
          
          <div className="flex-grow px-8 space-y-10 overflow-y-auto pb-12">
            {genStep === 1 && (
              <>
                <section>
                  <label className="text-[10px] font-black text-gray-300 uppercase tracking-[0.3em] block mb-5">Select Distance</label>
                  <div className="grid grid-cols-2 gap-4">
                    {Object.values(Distance).map((d) => (
                      <button
                        key={d}
                        onClick={() => setDistance(d)}
                        className={`py-8 rounded-[2.2rem] border-[4px] transition-all font-black text-xl ${
                          distance === d ? 'border-orange-500 bg-orange-50 text-orange-600 shadow-xl shadow-orange-100/50' : 'border-white bg-white text-gray-300'
                        }`}
                      >
                        {d}
                      </button>
                    ))}
                  </div>
                </section>
                <section>
                  <label className="text-[10px] font-black text-gray-300 uppercase tracking-[0.3em] block mb-5">Target Completion Time</label>
                  <div className="bg-white rounded-[2.2rem] p-8 shadow-sm border border-gray-100 group focus-within:border-orange-500 transition-all">
                    <input
                      type="text"
                      value={targetTime}
                      onChange={(e) => setTargetTime(e.target.value)}
                      className="w-full text-5xl font-mono font-black text-center text-gray-800 outline-none bg-transparent"
                    />
                    <p className="text-center text-gray-300 text-[10px] font-bold uppercase tracking-widest mt-4">Hours : Minutes : Seconds</p>
                  </div>
                </section>
              </>
            )}

            {genStep === 2 && (
              <div className="space-y-4">
                <label className="text-[10px] font-black text-gray-300 uppercase tracking-[0.3em] block mb-4">Training Methodology</label>
                {Object.values(Method).map((m) => (
                  <button
                    key={m}
                    onClick={() => setMethod(m)}
                    className={`w-full p-7 rounded-[2.5rem] border-[4px] transition-all text-left flex items-center justify-between bg-white shadow-sm ${
                      method === m ? 'border-orange-500 shadow-xl shadow-orange-100/50' : 'border-white'
                    }`}
                  >
                    <div>
                      <div className={`font-black text-xl ${method === m ? 'text-orange-600' : 'text-gray-800'}`}>{m}</div>
                      <p className="text-[10px] text-gray-400 font-black mt-1 uppercase tracking-[0.1em]">{m.includes('汉森') ? 'Hansons Cumulative Fatigue System' : 'Jack Daniels VDOT Training Science'}</p>
                    </div>
                    {method === m && (
                      <div className="w-10 h-10 bg-orange-500 rounded-2xl flex items-center justify-center text-white shadow-lg shadow-orange-200">
                        <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={4}><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg>
                      </div>
                    )}
                  </button>
                ))}
              </div>
            )}

            {genStep === 3 && tempPlan && (
              <div className="space-y-8 animate-fade-in">
                <div className="bg-white rounded-[2.5rem] p-8 shadow-sm border border-gray-100">
                   <h3 className="text-2xl font-black text-gray-800">{tempPlan.title}</h3>
                   <div className="flex gap-3 mt-3">
                      <span className="text-[10px] font-black bg-orange-100 text-orange-600 px-3 py-1 rounded-full uppercase">{tempPlan.distance}</span>
                      <span className="text-[10px] font-black bg-gray-100 text-gray-500 px-3 py-1 rounded-full uppercase">{tempPlan.targetTime}</span>
                   </div>
                </div>

                <div className="space-y-6">
                   {tempPlan.weeks.map((week) => (
                      <div key={week.weekNumber} className="space-y-3">
                         <div className="text-[10px] font-black text-gray-300 uppercase tracking-widest flex items-center gap-2">
                            <span className="w-3 h-3 bg-orange-500 rounded-full"></span>
                            Week {week.weekNumber}
                         </div>
                         <div className="bg-white rounded-[2rem] overflow-hidden border border-gray-100 divide-y divide-gray-50">
                            {week.days.map((day, idx) => (
                               <div key={idx} className="p-5 flex items-center gap-4">
                                  <div className="w-10 text-center flex-shrink-0">
                                     <div className="text-[10px] font-black text-gray-300 uppercase">{day.day}</div>
                                  </div>
                                  <div className="flex-grow">
                                     <div className="flex justify-between items-center mb-0.5">
                                        <span className={`text-[10px] font-black px-2 py-0.5 rounded-full ${getDayColor(day.type)} border`}>{day.type}</span>
                                        <span className="text-xs font-mono font-bold text-gray-400">{day.pace}</span>
                                     </div>
                                     <p className="text-xs font-bold text-gray-700 line-clamp-1 italic">{day.description}</p>
                                  </div>
                               </div>
                            ))}
                         </div>
                      </div>
                   ))}
                </div>
              </div>
            )}
          </div>

          <footer className="p-8 bg-white border-t border-gray-100 flex gap-4 rounded-t-[3rem] shadow-[0_-10px_40px_rgba(0,0,0,0.02)]">
            {genStep === 2 && (
              <button onClick={() => setGenStep(1)} className="flex-1 py-6 rounded-[2rem] border-4 border-gray-50 text-gray-300 font-black active:scale-95 transition-all">BACK</button>
            )}
            {genStep === 3 && (
              <button onClick={() => setGenStep(2)} className="flex-1 py-6 rounded-[2rem] border-4 border-gray-50 text-gray-300 font-black active:scale-95 transition-all">RE-EDIT</button>
            )}
            <button 
              onClick={() => {
                if (genStep === 1) setGenStep(2);
                else if (genStep === 2) handleGenerate();
                else finalizePlan();
              }}
              disabled={loading}
              className="flex-[2] py-6 bg-gray-900 text-white rounded-[2rem] font-black shadow-2xl shadow-gray-200 active:scale-95 transition-all flex items-center justify-center"
            >
              {loading ? (
                <div className="flex items-center gap-3">
                  <svg className="animate-spin h-6 w-6 text-orange-500" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>
                  <span className="animate-pulse">AI思考中...</span>
                </div>
              ) : (genStep === 1 ? 'NEXT STEP' : genStep === 2 ? 'GENERATE PLAN' : 'SYNC TO CALENDAR')}
            </button>
          </footer>
        </div>
      )}

      {selectedDay && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-black/60 backdrop-blur-2xl animate-fade-in" onClick={() => setSelectedDay(null)}>
          <div className="bg-white w-full max-w-sm rounded-[3.5rem] overflow-hidden shadow-[0_40px_100px_-15px_rgba(0,0,0,0.4)]" onClick={e => e.stopPropagation()}>
            <div className={`p-10 ${getDayColor(selectedDay.day.type)} relative overflow-hidden`}>
               <div className="absolute right-0 bottom-0 text-white/10 text-9xl font-black -mr-10 -mb-10 pointer-events-none select-none">RUN</div>
              <div className="flex justify-between items-start relative z-10">
                <div>
                  <div className="text-[10px] opacity-60 font-black uppercase tracking-[0.2em]">WEEK {selectedDay.weekIndex} · {selectedDay.day.day}</div>
                  <h3 className="text-4xl font-black mt-2 leading-tight tracking-tighter italic">{selectedDay.day.type}</h3>
                </div>
                <button onClick={() => setSelectedDay(null)} className="p-4 bg-white/30 rounded-2xl hover:bg-white/50 backdrop-blur-md transition-all active:scale-90">
                  <svg className="w-6 h-6 text-gray-900" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3.5} d="M6 18L18 6M6 6l12 12" /></svg>
                </button>
              </div>
            </div>
            <div className="p-10 space-y-8">
              <div className="grid grid-cols-2 gap-6">
                <div className="bg-gray-50 p-5 rounded-[2rem] border border-gray-100">
                  <div className="text-[10px] text-gray-400 uppercase font-black tracking-widest mb-2">TARGET PACE</div>
                  <div className="text-2xl font-mono font-black text-gray-800 tracking-tight">{selectedDay.day.pace}</div>
                </div>
                {selectedDay.day.distance && (
                  <div className="bg-gray-50 p-5 rounded-[2rem] border border-gray-100">
                    <div className="text-[10px] text-gray-400 uppercase font-black tracking-widest mb-2">DISTANCE</div>
                    <div className="text-2xl font-mono font-black text-gray-800 tracking-tight">{selectedDay.day.distance}</div>
                  </div>
                )}
              </div>
              <div className="space-y-3">
                <div className="text-[10px] text-gray-300 uppercase font-black tracking-[0.3em] px-2 flex items-center gap-2">
                   <div className="w-2 h-2 bg-orange-500 rounded-full"></div>
                   Coaching Guide
                </div>
                <p className="text-gray-700 leading-relaxed text-base font-bold italic bg-orange-50/20 p-6 rounded-[2.5rem] border border-orange-100/30 shadow-inner">
                  "{selectedDay.day.description}"
                </p>
              </div>
              <button 
                onClick={() => setSelectedDay(null)}
                className="w-full py-6 bg-gray-900 text-white font-black rounded-[2rem] shadow-2xl shadow-gray-200 active:scale-95 transition-all mt-4 uppercase tracking-[0.2em]"
              >
                GOT IT
              </button>
            </div>
          </div>
        </div>
      )}

      <style>{`
        .animate-fade-in {
          animation: fadeIn 0.4s cubic-bezier(0.16, 1, 0.3, 1);
        }
        .animate-slide-up {
          animation: slideUp 0.6s cubic-bezier(0.16, 1, 0.3, 1);
        }
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(30px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes slideUp {
          from { transform: translateY(100%); }
          to { transform: translateY(0); }
        }
        .line-clamp-1 {
          display: -webkit-box;
          -webkit-line-clamp: 1;
          -webkit-box-orient: vertical;  
          overflow: hidden;
        }
      `}</style>
    </div>
  );
};

export default App;
