import api from './api';
export const workerService={
  getWorkers:params=>api.get('/workers',{params}),
  getWorkerById:id=>api.get('/workers/'+id),
  updateAvailability:isAvailable=>api.patch('/workers/availability',{isAvailable}),
  matchWorkers:requirement=>api.post('/matching/workers',requirement)
};
export default workerService;
