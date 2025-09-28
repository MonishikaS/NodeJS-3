const express = require('express');
const bodyParser = require('body-parser');

const app = express();
app.use(bodyParser.json());

const LOCK_DURATION = 60 * 1000;

let seats = {};
for (let i = 1; i <= 10; i++) {
  seats[`A${i}`] = { status: 'available', lockedBy: null, lockTimer: null };
}

app.get('/', (req, res) => {
  res.send('Welcome to the Seat Booking API! Visit /seats to see all seats.');
});

app.get('/seats', (req, res) => {
  const seatStatus = {};
  for (const seat in seats) seatStatus[seat] = seats[seat].status;
  res.json(seatStatus);
});

app.post('/lock', (req, res) => {
  const { seatId, userId } = req.body;
  if (!seats[seatId]) return res.status(404).json({ message: 'Seat not found' });

  const seat = seats[seatId];

  if (seat.status === 'booked') return res.status(400).json({ message: 'Seat already booked' });
  if (seat.status === 'locked') return res.status(400).json({ message: `Seat locked by another user` });

  seat.status = 'locked';
  seat.lockedBy = userId;

  seat.lockTimer = setTimeout(() => {
    seat.status = 'available';
    seat.lockedBy = null;
    seat.lockTimer = null;
    console.log(`Lock expired for seat ${seatId}`);
  }, LOCK_DURATION);

  res.json({ message: `Seat ${seatId} locked successfully for ${userId}` });
});

app.post('/confirm', (req, res) => {
  const { seatId, userId } = req.body;
  if (!seats[seatId]) return res.status(404).json({ message: 'Seat not found' });

  const seat = seats[seatId];

  if (seat.status !== 'locked' || seat.lockedBy !== userId) {
    return res.status(400).json({ message: 'Seat not locked by you or already booked' });
  }

  seat.status = 'booked';
  clearTimeout(seat.lockTimer);
  seat.lockTimer = null;
  seat.lockedBy = null;

  res.json({ message: `Seat ${seatId} successfully booked by ${userId}` });
});

app.post('/cancel', (req, res) => {
  const { seatId, userId } = req.body;
  if (!seats[seatId]) return res.status(404).json({ message: 'Seat not found' });

  const seat = seats[seatId];

  if (seat.status !== 'locked' || seat.lockedBy !== userId) {
    return res.status(400).json({ message: 'Seat not locked by you or already booked' });
  }

  seat.status = 'available';
  clearTimeout(seat.lockTimer);
  seat.lockTimer = null;
  seat.lockedBy = null;

  res.json({ message: `Seat ${seatId} lock cancelled by ${userId}` });
});

const PORT = 3000;
app.listen(PORT, "0.0.0.0", () => console.log(`Server running at http://localhost:${PORT}`));
