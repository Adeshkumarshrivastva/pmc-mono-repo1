import dayjs from './dayjs';
import { minutesToHHMM } from './date';
export const DAY_MAP = {
    SUNDAY: 0,
    MONDAY: 1,
    TUESDAY: 2,
    WEDNESDAY: 3,
    THURSDAY: 4,
    FRIDAY: 5,
    SATURDAY: 6,
};
export function getDatesInMonth(year, month) {
    const startDate = dayjs(`${year}-${month}-01`);
    const daysInMonth = startDate.daysInMonth();
    return Array.from({ length: daysInMonth }, (_, i) => startDate.add(i, 'day'));
}
export function generateDaySlots(daySchedule, duration) {
    const slots = [];
    daySchedule.forEach((range) => {
        for (let time = range.start; time + duration <= range.end; time += duration) {
            slots.push({
                startTime: time,
                displayTime: minutesToHHMM(time),
            });
        }
    });
    return slots;
}
export function isSlotOverlapping(slotA, slotB) {
    return slotA.start < slotB.end && slotA.end > slotB.start;
}
export function formatCurrency(amount, currency) {
    return new Intl.NumberFormat('en-IN', {
        style: 'currency',
        currency: currency,
    }).format(amount);
}
