import { Router } from 'express';
import { getProgramByNumber, getPrograms } from '../services/programRepository.js';

const programasRouter = Router();

programasRouter.get('/', (_req, res) => {
    res.json(getPrograms());
});

programasRouter.get('/:numero', (req, res) => {
    const program = getProgramByNumber(req.params.numero);

    if (!program) {
        res.status(404).json({ error: 'Programa no encontrado' });
        return;
    }

    res.json(program);
});

programasRouter.get('/:numero/indicadores', (req, res) => {
    const program = getProgramByNumber(req.params.numero);

    if (!program) {
        res.status(404).json({ error: 'Programa no encontrado' });
        return;
    }

    res.json(program.indicadores || []);
});

export { programasRouter };
