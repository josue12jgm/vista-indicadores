import { Router } from 'express';
import { getIndicatorById, getIndicators } from '../services/programRepository.js';

const indicadoresRouter = Router();

indicadoresRouter.get('/', (_req, res) => {
    res.json(getIndicators());
});

indicadoresRouter.get('/:id', (req, res) => {
    const indicator = getIndicatorById(req.params.id);

    if (!indicator) {
        res.status(404).json({ error: 'Indicador no encontrado' });
        return;
    }

    res.json(indicator);
});

indicadoresRouter.get('/:id/historico', (req, res) => {
    const indicator = getIndicatorById(req.params.id);

    if (!indicator) {
        res.status(404).json({ error: 'Indicador no encontrado' });
        return;
    }

    res.json(indicator.historico || []);
});

export { indicadoresRouter };
