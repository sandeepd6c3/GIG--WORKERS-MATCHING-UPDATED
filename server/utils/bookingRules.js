export const transitions={
  customer:{pending:['cancelled'],accepted:['cancelled']},
  worker:{pending:['accepted','rejected'],accepted:['in_progress','cancelled'],in_progress:['completed']},
  admin:{pending:['cancelled'],accepted:['cancelled'],in_progress:['cancelled']}
};
export function canTransition(role,oldStatus,newStatus){return (transitions[role]?.[oldStatus]||[]).includes(newStatus);}
export function priceFor(hours,rate){
  if(!Number.isInteger(hours)||hours<1||hours>8||!Number.isFinite(rate)||rate<=0)throw new RangeError('Invalid hours or rate');
  return Math.round(hours*rate*100)/100;
}
