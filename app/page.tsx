'use client';

import { useState, useEffect } from 'react';
import { format, addDays, startOfWeek, isToday, isTomorrow } from 'date-fns';
import { Calendar, Target, BookOpen, Bell, Plus, X, Check, Settings } from 'lucide-react';

interface ScheduleEvent {
  id: string;
  title: string;
  time: string;
  date: string;
  color: string;
}

interface Goal {
  id: string;
  title: string;
  progress: number;
  deadline: string;
  completed: boolean;
}

interface Assignment {
  id: string;
  title: string;
  course: string;
  dueDate: string;
  priority: 'high' | 'medium' | 'low';
  completed: boolean;
  fromCanvas?: boolean;
}

interface Reminder {
  id: string;
  text: string;
  time: string;
  completed: boolean;
}

interface CanvasConfig {
  apiUrl: string;
  apiToken: string;
}

export default function Dashboard() {
  const [schedule, setSchedule] = useState<ScheduleEvent[]>([]);
  const [goals, setGoals] = useState<Goal[]>([]);
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [reminders, setReminders] = useState<Reminder[]>([]);
  const [currentDate] = useState(new Date());

  const [showAddEvent, setShowAddEvent] = useState(false);
  const [showAddGoal, setShowAddGoal] = useState(false);
  const [showAddAssignment, setShowAddAssignment] = useState(false);
  const [showAddReminder, setShowAddReminder] = useState(false);
  const [showCanvasSettings, setShowCanvasSettings] = useState(false);

  const [canvasConfig, setCanvasConfig] = useState<CanvasConfig>({
    apiUrl: '',
    apiToken: ''
  });

  // Load data from localStorage
  useEffect(() => {
    const savedSchedule = localStorage.getItem('schedule');
    const savedGoals = localStorage.getItem('goals');
    const savedAssignments = localStorage.getItem('assignments');
    const savedReminders = localStorage.getItem('reminders');
    const savedCanvasConfig = localStorage.getItem('canvasConfig');

    if (savedSchedule) setSchedule(JSON.parse(savedSchedule));
    if (savedGoals) setGoals(JSON.parse(savedGoals));
    if (savedAssignments) setAssignments(JSON.parse(savedAssignments));
    if (savedReminders) setReminders(JSON.parse(savedReminders));
    if (savedCanvasConfig) setCanvasConfig(JSON.parse(savedCanvasConfig));
  }, []);

  // Save data to localStorage
  useEffect(() => {
    localStorage.setItem('schedule', JSON.stringify(schedule));
  }, [schedule]);

  useEffect(() => {
    localStorage.setItem('goals', JSON.stringify(goals));
  }, [goals]);

  useEffect(() => {
    localStorage.setItem('assignments', JSON.stringify(assignments));
  }, [assignments]);

  useEffect(() => {
    localStorage.setItem('reminders', JSON.stringify(reminders));
  }, [reminders]);

  useEffect(() => {
    localStorage.setItem('canvasConfig', JSON.stringify(canvasConfig));
  }, [canvasConfig]);

  const fetchCanvasAssignments = async () => {
    if (!canvasConfig.apiUrl || !canvasConfig.apiToken) {
      alert('Please configure Canvas API settings first');
      return;
    }

    try {
      const response = await fetch('/api/canvas/assignments', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(canvasConfig),
      });

      if (response.ok) {
        const canvasAssignments = await response.json();
        const newAssignments: Assignment[] = canvasAssignments.map((a: any) => ({
          id: `canvas-${a.id}`,
          title: a.name,
          course: a.course_name || 'Canvas Course',
          dueDate: a.due_at ? format(new Date(a.due_at), 'yyyy-MM-dd') : '',
          priority: 'medium',
          completed: a.submission?.workflow_state === 'submitted',
          fromCanvas: true,
        }));

        setAssignments(prev => {
          const nonCanvasAssignments = prev.filter(a => !a.fromCanvas);
          return [...nonCanvasAssignments, ...newAssignments];
        });
      } else {
        alert('Failed to fetch Canvas assignments. Check your API settings.');
      }
    } catch (error) {
      console.error('Canvas fetch error:', error);
      alert('Error connecting to Canvas. Please check your settings.');
    }
  };

  const addScheduleEvent = (event: Omit<ScheduleEvent, 'id'>) => {
    setSchedule([...schedule, { ...event, id: Date.now().toString() }]);
    setShowAddEvent(false);
  };

  const addGoal = (goal: Omit<Goal, 'id'>) => {
    setGoals([...goals, { ...goal, id: Date.now().toString() }]);
    setShowAddGoal(false);
  };

  const addAssignment = (assignment: Omit<Assignment, 'id' | 'fromCanvas'>) => {
    setAssignments([...assignments, { ...assignment, id: Date.now().toString(), fromCanvas: false }]);
    setShowAddAssignment(false);
  };

  const addReminder = (reminder: Omit<Reminder, 'id'>) => {
    setReminders([...reminders, { ...reminder, id: Date.now().toString() }]);
    setShowAddReminder(false);
  };

  const toggleGoalComplete = (id: string) => {
    setGoals(goals.map(g => g.id === id ? { ...g, completed: !g.completed, progress: g.completed ? g.progress : 100 } : g));
  };

  const toggleAssignmentComplete = (id: string) => {
    setAssignments(assignments.map(a => a.id === id ? { ...a, completed: !a.completed } : a));
  };

  const toggleReminderComplete = (id: string) => {
    setReminders(reminders.map(r => r.id === id ? { ...r, completed: !r.completed } : r));
  };

  const deleteScheduleEvent = (id: string) => {
    setSchedule(schedule.filter(e => e.id !== id));
  };

  const deleteGoal = (id: string) => {
    setGoals(goals.filter(g => g.id !== id));
  };

  const deleteAssignment = (id: string) => {
    setAssignments(assignments.filter(a => a.id !== id));
  };

  const deleteReminder = (id: string) => {
    setReminders(reminders.filter(r => r.id !== id));
  };

  const updateGoalProgress = (id: string, progress: number) => {
    setGoals(goals.map(g => g.id === id ? { ...g, progress, completed: progress >= 100 } : g));
  };

  const getTodaySchedule = () => {
    const today = format(currentDate, 'yyyy-MM-dd');
    return schedule.filter(e => e.date === today).sort((a, b) => a.time.localeCompare(b.time));
  };

  const getUpcomingAssignments = () => {
    return assignments
      .filter(a => !a.completed)
      .sort((a, b) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime())
      .slice(0, 5);
  };

  const getTodayReminders = () => {
    return reminders.filter(r => !r.completed);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-gray-900 dark:to-gray-800 p-4 md:p-8">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-4xl font-bold text-gray-800 dark:text-white">Personal Dashboard</h1>
            <p className="text-gray-600 dark:text-gray-300 mt-2">{format(currentDate, 'EEEE, MMMM d, yyyy')}</p>
          </div>
          <button
            onClick={() => setShowCanvasSettings(true)}
            className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition"
          >
            <Settings className="w-5 h-5" />
            Canvas Settings
          </button>
        </div>

        {/* Main Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
          {/* Today's Schedule */}
          <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-lg p-6">
            <div className="flex justify-between items-center mb-4">
              <div className="flex items-center gap-2">
                <Calendar className="w-6 h-6 text-blue-600" />
                <h2 className="text-2xl font-bold text-gray-800 dark:text-white">Today's Schedule</h2>
              </div>
              <button
                onClick={() => setShowAddEvent(true)}
                className="p-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition"
              >
                <Plus className="w-5 h-5" />
              </button>
            </div>
            <div className="space-y-3 max-h-96 overflow-y-auto">
              {getTodaySchedule().length === 0 ? (
                <p className="text-gray-500 dark:text-gray-400 text-center py-8">No events scheduled for today</p>
              ) : (
                getTodaySchedule().map(event => (
                  <div key={event.id} className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
                    <div className="flex items-center gap-3">
                      <div className={`w-1 h-12 ${event.color} rounded`}></div>
                      <div>
                        <p className="font-semibold text-gray-800 dark:text-white">{event.title}</p>
                        <p className="text-sm text-gray-600 dark:text-gray-300">{event.time}</p>
                      </div>
                    </div>
                    <button onClick={() => deleteScheduleEvent(event.id)} className="text-red-500 hover:text-red-700">
                      <X className="w-5 h-5" />
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Goals */}
          <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-lg p-6">
            <div className="flex justify-between items-center mb-4">
              <div className="flex items-center gap-2">
                <Target className="w-6 h-6 text-green-600" />
                <h2 className="text-2xl font-bold text-gray-800 dark:text-white">Goals</h2>
              </div>
              <button
                onClick={() => setShowAddGoal(true)}
                className="p-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition"
              >
                <Plus className="w-5 h-5" />
              </button>
            </div>
            <div className="space-y-4 max-h-96 overflow-y-auto">
              {goals.length === 0 ? (
                <p className="text-gray-500 dark:text-gray-400 text-center py-8">No goals set</p>
              ) : (
                goals.map(goal => (
                  <div key={goal.id} className="p-4 bg-gray-50 dark:bg-gray-700 rounded-lg">
                    <div className="flex justify-between items-start mb-2">
                      <div className="flex items-center gap-2">
                        <button onClick={() => toggleGoalComplete(goal.id)}>
                          <div className={`w-5 h-5 rounded border-2 flex items-center justify-center ${goal.completed ? 'bg-green-600 border-green-600' : 'border-gray-400'}`}>
                            {goal.completed && <Check className="w-4 h-4 text-white" />}
                          </div>
                        </button>
                        <p className={`font-semibold text-gray-800 dark:text-white ${goal.completed ? 'line-through' : ''}`}>{goal.title}</p>
                      </div>
                      <button onClick={() => deleteGoal(goal.id)} className="text-red-500 hover:text-red-700">
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                    <p className="text-sm text-gray-600 dark:text-gray-300 mb-2">Deadline: {goal.deadline}</p>
                    <div className="flex items-center gap-2">
                      <div className="flex-1 bg-gray-200 dark:bg-gray-600 rounded-full h-2">
                        <div className="bg-green-600 h-2 rounded-full transition-all" style={{ width: `${goal.progress}%` }}></div>
                      </div>
                      <span className="text-sm font-semibold text-gray-800 dark:text-white">{goal.progress}%</span>
                    </div>
                    {!goal.completed && (
                      <input
                        type="range"
                        min="0"
                        max="100"
                        value={goal.progress}
                        onChange={(e) => updateGoalProgress(goal.id, parseInt(e.target.value))}
                        className="w-full mt-2"
                      />
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Bottom Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Assignments */}
          <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-lg p-6">
            <div className="flex justify-between items-center mb-4">
              <div className="flex items-center gap-2">
                <BookOpen className="w-6 h-6 text-purple-600" />
                <h2 className="text-2xl font-bold text-gray-800 dark:text-white">Assignments</h2>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={fetchCanvasAssignments}
                  className="px-3 py-2 bg-orange-600 text-white rounded-lg hover:bg-orange-700 transition text-sm"
                >
                  Sync Canvas
                </button>
                <button
                  onClick={() => setShowAddAssignment(true)}
                  className="p-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition"
                >
                  <Plus className="w-5 h-5" />
                </button>
              </div>
            </div>
            <div className="space-y-3 max-h-96 overflow-y-auto">
              {getUpcomingAssignments().length === 0 ? (
                <p className="text-gray-500 dark:text-gray-400 text-center py-8">No pending assignments</p>
              ) : (
                getUpcomingAssignments().map(assignment => (
                  <div key={assignment.id} className={`p-4 bg-gray-50 dark:bg-gray-700 rounded-lg border-l-4 ${
                    assignment.priority === 'high' ? 'border-red-500' :
                    assignment.priority === 'medium' ? 'border-yellow-500' :
                    'border-green-500'
                  }`}>
                    <div className="flex justify-between items-start">
                      <div className="flex items-center gap-2 flex-1">
                        <button onClick={() => toggleAssignmentComplete(assignment.id)}>
                          <div className={`w-5 h-5 rounded border-2 flex items-center justify-center ${assignment.completed ? 'bg-purple-600 border-purple-600' : 'border-gray-400'}`}>
                            {assignment.completed && <Check className="w-4 h-4 text-white" />}
                          </div>
                        </button>
                        <div>
                          <p className={`font-semibold text-gray-800 dark:text-white ${assignment.completed ? 'line-through' : ''}`}>
                            {assignment.title}
                            {assignment.fromCanvas && <span className="ml-2 text-xs bg-orange-100 text-orange-800 px-2 py-1 rounded">Canvas</span>}
                          </p>
                          <p className="text-sm text-gray-600 dark:text-gray-300">{assignment.course}</p>
                          <p className="text-xs text-gray-500 dark:text-gray-400">Due: {format(new Date(assignment.dueDate), 'MMM d, yyyy')}</p>
                        </div>
                      </div>
                      <button onClick={() => deleteAssignment(assignment.id)} className="text-red-500 hover:text-red-700">
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Reminders */}
          <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-lg p-6">
            <div className="flex justify-between items-center mb-4">
              <div className="flex items-center gap-2">
                <Bell className="w-6 h-6 text-orange-600" />
                <h2 className="text-2xl font-bold text-gray-800 dark:text-white">Reminders</h2>
              </div>
              <button
                onClick={() => setShowAddReminder(true)}
                className="p-2 bg-orange-600 text-white rounded-lg hover:bg-orange-700 transition"
              >
                <Plus className="w-5 h-5" />
              </button>
            </div>
            <div className="space-y-3 max-h-96 overflow-y-auto">
              {getTodayReminders().length === 0 ? (
                <p className="text-gray-500 dark:text-gray-400 text-center py-8">No active reminders</p>
              ) : (
                getTodayReminders().map(reminder => (
                  <div key={reminder.id} className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
                    <div className="flex items-center gap-3 flex-1">
                      <button onClick={() => toggleReminderComplete(reminder.id)}>
                        <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${reminder.completed ? 'bg-orange-600 border-orange-600' : 'border-gray-400'}`}>
                          {reminder.completed && <Check className="w-4 h-4 text-white" />}
                        </div>
                      </button>
                      <div>
                        <p className={`font-semibold text-gray-800 dark:text-white ${reminder.completed ? 'line-through' : ''}`}>{reminder.text}</p>
                        <p className="text-sm text-gray-600 dark:text-gray-300">{reminder.time}</p>
                      </div>
                    </div>
                    <button onClick={() => deleteReminder(reminder.id)} className="text-red-500 hover:text-red-700">
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Add Event Modal */}
      {showAddEvent && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 max-w-md w-full">
            <h3 className="text-xl font-bold mb-4 text-gray-800 dark:text-white">Add Schedule Event</h3>
            <form onSubmit={(e) => {
              e.preventDefault();
              const formData = new FormData(e.currentTarget);
              addScheduleEvent({
                title: formData.get('title') as string,
                time: formData.get('time') as string,
                date: formData.get('date') as string,
                color: formData.get('color') as string,
              });
            }}>
              <input name="title" placeholder="Event title" required className="w-full p-3 mb-3 border rounded-lg dark:bg-gray-700 dark:border-gray-600 dark:text-white" />
              <input name="time" type="time" required className="w-full p-3 mb-3 border rounded-lg dark:bg-gray-700 dark:border-gray-600 dark:text-white" />
              <input name="date" type="date" required className="w-full p-3 mb-3 border rounded-lg dark:bg-gray-700 dark:border-gray-600 dark:text-white" />
              <select name="color" className="w-full p-3 mb-3 border rounded-lg dark:bg-gray-700 dark:border-gray-600 dark:text-white">
                <option value="bg-blue-500">Blue</option>
                <option value="bg-green-500">Green</option>
                <option value="bg-red-500">Red</option>
                <option value="bg-yellow-500">Yellow</option>
                <option value="bg-purple-500">Purple</option>
              </select>
              <div className="flex gap-3">
                <button type="button" onClick={() => setShowAddEvent(false)} className="flex-1 p-3 border rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700">Cancel</button>
                <button type="submit" className="flex-1 p-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700">Add</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Goal Modal */}
      {showAddGoal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 max-w-md w-full">
            <h3 className="text-xl font-bold mb-4 text-gray-800 dark:text-white">Add Goal</h3>
            <form onSubmit={(e) => {
              e.preventDefault();
              const formData = new FormData(e.currentTarget);
              addGoal({
                title: formData.get('title') as string,
                progress: 0,
                deadline: formData.get('deadline') as string,
                completed: false,
              });
            }}>
              <input name="title" placeholder="Goal title" required className="w-full p-3 mb-3 border rounded-lg dark:bg-gray-700 dark:border-gray-600 dark:text-white" />
              <input name="deadline" type="date" required className="w-full p-3 mb-3 border rounded-lg dark:bg-gray-700 dark:border-gray-600 dark:text-white" />
              <div className="flex gap-3">
                <button type="button" onClick={() => setShowAddGoal(false)} className="flex-1 p-3 border rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700">Cancel</button>
                <button type="submit" className="flex-1 p-3 bg-green-600 text-white rounded-lg hover:bg-green-700">Add</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Assignment Modal */}
      {showAddAssignment && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 max-w-md w-full">
            <h3 className="text-xl font-bold mb-4 text-gray-800 dark:text-white">Add Assignment</h3>
            <form onSubmit={(e) => {
              e.preventDefault();
              const formData = new FormData(e.currentTarget);
              addAssignment({
                title: formData.get('title') as string,
                course: formData.get('course') as string,
                dueDate: formData.get('dueDate') as string,
                priority: formData.get('priority') as 'high' | 'medium' | 'low',
                completed: false,
              });
            }}>
              <input name="title" placeholder="Assignment title" required className="w-full p-3 mb-3 border rounded-lg dark:bg-gray-700 dark:border-gray-600 dark:text-white" />
              <input name="course" placeholder="Course name" required className="w-full p-3 mb-3 border rounded-lg dark:bg-gray-700 dark:border-gray-600 dark:text-white" />
              <input name="dueDate" type="date" required className="w-full p-3 mb-3 border rounded-lg dark:bg-gray-700 dark:border-gray-600 dark:text-white" />
              <select name="priority" className="w-full p-3 mb-3 border rounded-lg dark:bg-gray-700 dark:border-gray-600 dark:text-white">
                <option value="high">High Priority</option>
                <option value="medium">Medium Priority</option>
                <option value="low">Low Priority</option>
              </select>
              <div className="flex gap-3">
                <button type="button" onClick={() => setShowAddAssignment(false)} className="flex-1 p-3 border rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700">Cancel</button>
                <button type="submit" className="flex-1 p-3 bg-purple-600 text-white rounded-lg hover:bg-purple-700">Add</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Reminder Modal */}
      {showAddReminder && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 max-w-md w-full">
            <h3 className="text-xl font-bold mb-4 text-gray-800 dark:text-white">Add Reminder</h3>
            <form onSubmit={(e) => {
              e.preventDefault();
              const formData = new FormData(e.currentTarget);
              addReminder({
                text: formData.get('text') as string,
                time: formData.get('time') as string,
                completed: false,
              });
            }}>
              <input name="text" placeholder="Reminder text" required className="w-full p-3 mb-3 border rounded-lg dark:bg-gray-700 dark:border-gray-600 dark:text-white" />
              <input name="time" type="time" required className="w-full p-3 mb-3 border rounded-lg dark:bg-gray-700 dark:border-gray-600 dark:text-white" />
              <div className="flex gap-3">
                <button type="button" onClick={() => setShowAddReminder(false)} className="flex-1 p-3 border rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700">Cancel</button>
                <button type="submit" className="flex-1 p-3 bg-orange-600 text-white rounded-lg hover:bg-orange-700">Add</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Canvas Settings Modal */}
      {showCanvasSettings && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 max-w-md w-full">
            <h3 className="text-xl font-bold mb-4 text-gray-800 dark:text-white">Canvas API Settings</h3>
            <form onSubmit={(e) => {
              e.preventDefault();
              const formData = new FormData(e.currentTarget);
              setCanvasConfig({
                apiUrl: formData.get('apiUrl') as string,
                apiToken: formData.get('apiToken') as string,
              });
              setShowCanvasSettings(false);
            }}>
              <div className="mb-4">
                <label className="block text-sm font-medium mb-2 text-gray-700 dark:text-gray-300">Canvas Instance URL</label>
                <input
                  name="apiUrl"
                  type="url"
                  placeholder="https://canvas.instructure.com"
                  defaultValue={canvasConfig.apiUrl}
                  required
                  className="w-full p-3 border rounded-lg dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                />
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">Your institution's Canvas URL</p>
              </div>
              <div className="mb-4">
                <label className="block text-sm font-medium mb-2 text-gray-700 dark:text-gray-300">API Access Token</label>
                <input
                  name="apiToken"
                  type="password"
                  placeholder="Your Canvas API token"
                  defaultValue={canvasConfig.apiToken}
                  required
                  className="w-full p-3 border rounded-lg dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                />
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">Generate from Account → Settings → New Access Token</p>
              </div>
              <div className="flex gap-3">
                <button type="button" onClick={() => setShowCanvasSettings(false)} className="flex-1 p-3 border rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700">Cancel</button>
                <button type="submit" className="flex-1 p-3 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700">Save</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
