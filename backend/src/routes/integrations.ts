import { Router } from 'express';

const router = Router();

router.get('/:provider/auth', (req, res) => {
  res.json({ message: `${req.params.provider} OAuth endpoint` });
});

export default router;
