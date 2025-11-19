import { useState } from 'react';
import { ChevronLeft, ChevronRight, Calendar as CalendarIcon } from 'lucide-react';
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isSameMonth, isSameDay, addMonths, subMonths, startOfWeek, endOfWeek } from 'date-fns';
import { de } from 'date-fns/locale';
import type { ShiftWithDetails } from '../../types/database';

interface ShiftCalendarProps {
  shifts: ShiftWithDetails[];
  onDateClick: (date: Date) => void;
}

export function ShiftCalendar({ shifts, onDateClick }: ShiftCalendarProps) {
  const [currentMonth, setCurrentMonth] = useState(new Date());

  const monthStart = startOfMonth(currentMonth);
  const monthEnd = endOfMonth(currentMonth);
  const calendarStart = startOfWeek(monthStart, { weekStartsOn: 1 });
  const calendarEnd = endOfWeek(monthEnd, { weekStartsOn: 1 });

  const days = eachDayOfInterval({ start: calendarStart, end: calendarEnd });
  const weekDays = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'];

  const getShiftsForDay = (date: Date) => {
    return shifts.filter(shift =>
      isSameDay(new Date(shift.date), date)
    );
  };

  const previousMonth = () => {
    setCurrentMonth(subMonths(currentMonth, 1));
  };

  const nextMonth = () => {
    setCurrentMonth(addMonths(currentMonth, 1));
  };

  return (
    <div className="bg-white rounded-xl shadow-lg p-6">
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-xl font-bold text-gray-800 flex items-center space-x-2">
          <CalendarIcon className="w-6 h-6 text-primary" />
          <span>Kalenderansicht</span>
        </h3>
        <div className="flex items-center space-x-4">
          <button
            onClick={previousMonth}
            className="p-2 hover:bg-gray-100 rounded-lg transition"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <span className="font-semibold text-lg min-w-[200px] text-center">
            {format(currentMonth, 'MMMM yyyy', { locale: de })}
          </span>
          <button
            onClick={nextMonth}
            className="p-2 hover:bg-gray-100 rounded-lg transition"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-7 gap-2">
        {weekDays.map(day => (
          <div
            key={day}
            className="text-center font-semibold text-sm text-gray-600 py-2"
          >
            {day}
          </div>
        ))}

        {days.map((day, idx) => {
          const dayShifts = getShiftsForDay(day);
          const isCurrentMonth = isSameMonth(day, currentMonth);
          const isToday = isSameDay(day, new Date());

          return (
            <button
              key={idx}
              onClick={() => onDateClick(day)}
              className={`
                min-h-[100px] p-2 rounded-lg border transition-all
                ${isCurrentMonth ? 'bg-white' : 'bg-gray-50'}
                ${isToday ? 'border-primary border-2' : 'border-gray-200'}
                ${dayShifts.length > 0 ? 'hover:shadow-md' : 'hover:bg-gray-50'}
              `}
            >
              <div className={`text-sm font-medium mb-1 ${
                isToday ? 'text-primary font-bold' :
                isCurrentMonth ? 'text-gray-800' : 'text-gray-400'
              }`}>
                {format(day, 'd')}
              </div>

              <div className="space-y-1">
                {dayShifts.slice(0, 3).map(shift => (
                  <div
                    key={shift.id}
                    className="text-xs bg-primary text-white rounded px-2 py-1 truncate"
                    title={`${shift.employee.first_name} ${shift.employee.last_name} - ${shift.start_time}`}
                  >
                    {shift.employee.first_name[0]}. {shift.employee.last_name}
                  </div>
                ))}
                {dayShifts.length > 3 && (
                  <div className="text-xs text-gray-500 font-medium">
                    +{dayShifts.length - 3} mehr
                  </div>
                )}
              </div>
            </button>
          );
        })}
      </div>

      <div className="mt-4 flex items-center space-x-4 text-sm text-gray-600">
        <div className="flex items-center space-x-2">
          <div className="w-4 h-4 border-2 border-primary rounded"></div>
          <span>Heute</span>
        </div>
        <div className="flex items-center space-x-2">
          <div className="w-4 h-4 bg-primary rounded"></div>
          <span>Schichten</span>
        </div>
      </div>
    </div>
  );
}
