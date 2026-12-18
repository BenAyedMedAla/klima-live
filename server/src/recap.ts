/** Récapitulatif de fin de séance (fonction pure). */
import type { SessionRecap } from '../../shared/types';
import { computeHeatmap } from './analytics';
import { getCourse } from './courses';
import { findMisconception, findQuiz, getKnowledge, getSlideKnowledge } from './knowledge';
import type { Session } from './state';

export function computeRecap(session: Session): SessionRecap {
  const kb = getKnowledge(session.courseId);
  const title = (slide: number) => getSlideKnowledge(kb, slide)?.title ?? `Slide ${slide}`;
  const students = [...session.students.values()];
  const signals = [...session.signals.values()];
  const heat = computeHeatmap(signals);

  // Participation : couples (étudiant, slide parcourue) ayant un ressenti.
  const visited = [...session.visitedSlides];
  const possible = students.length * visited.length;
  const given = signals.filter((s) => session.visitedSlides.has(s.slide)).length;

  // Quiz joués (historique + quiz encore ouvert).
  const runs = [
    ...session.quizHistory,
    ...(session.activeQuiz ? [{ quizId: session.activeQuiz.quizId, slide: session.activeQuiz.slide, answers: session.activeQuiz.answers }] : []),
  ].filter((r) => r.answers.size > 0);
  let totalAnswers = 0;
  let totalCorrect = 0;
  const quizResults = runs.map((r) => {
    const found = findQuiz(kb, r.quizId);
    const answers = [...r.answers.values()];
    const correct = answers.filter((a) => found?.quiz.options.find((o) => o.id === a)?.correct).length;
    totalAnswers += answers.length;
    totalCorrect += correct;
    const byMisc = new Map<string, number>();
    for (const a of answers) {
      const m = found?.quiz.options.find((o) => o.id === a)?.misconception;
      if (m) byMisc.set(m, (byMisc.get(m) ?? 0) + 1);
    }
    const top = [...byMisc.entries()].sort((a, b) => b[1] - a[1])[0];
    return {
      quizId: r.quizId,
      slide: r.slide,
      question: found?.quiz.question ?? r.quizId,
      answers: answers.length,
      correctRate: answers.length ? correct / answers.length : 0,
      dominantMisconception: top ? findMisconception(kb, r.slide, top[0])?.label : undefined,
    };
  });

  const entries = [...session.insightStatus.values()];
  // Confusion principale : celle que le professeur a traitée (insight partagé), sinon la première détectée.
  const confusionOf = (slide: number) => {
    const clarify = entries.filter((e) => e.snapshot.slide === slide && e.snapshot.type === 'clarify' && e.snapshot.misconceptionId);
    return (clarify.find((e) => e.difficultyAtShare != null) ?? clarify[0])?.snapshot.misconceptionId;
  };

  // Difficulté de pointe : si une clarification a été partagée, on retient le niveau d'avant.
  const peak = (slide: number, current: number) =>
    Math.max(current, ...entries.filter((e) => e.snapshot.slide === slide && e.difficultyAtShare != null).map((e) => e.difficultyAtShare!));

  const hardestSlides = heat
    .map((h) => ({ ...h, respondents: h.ok + h.unsure + h.lost, difficultyRate: peak(h.slide, h.difficultyRate) }))
    .filter((h) => h.respondents >= 2 && h.difficultyRate >= 0.25)
    .sort((a, b) => b.difficultyRate - a.difficultyRate)
    .slice(0, 3)
    .map((h) => {
      const m = confusionOf(h.slide);
      return {
        slide: h.slide,
        title: title(h.slide),
        difficultyRate: h.difficultyRate,
        respondents: h.respondents,
        mainConfusion: m ? findMisconception(kb, h.slide, m)?.label : undefined,
      };
    });

  // Clarifications efficaces : insight résolu, ou partagé avec une baisse nette (≥ 10 pts) de la difficulté.
  const whatWorked = entries
    .filter((e) => (e.status === 'resolved' || e.status === 'shared') && e.difficultyAtShare != null)
    .map((e) => {
      const h = heat.find((x) => x.slide === e.snapshot.slide);
      return {
        slide: e.snapshot.slide,
        title: title(e.snapshot.slide),
        label: e.snapshot.misconceptionId
          ? findMisconception(kb, e.snapshot.slide, e.snapshot.misconceptionId)?.label ?? e.snapshot.title
          : e.snapshot.title,
        before: e.difficultyAtShare ?? 0,
        after: h?.difficultyRate ?? 0,
        resolved: e.status === 'resolved',
      };
    })
    .filter((w, i, all) => (w.resolved || w.before - w.after >= 0.1) && all.findIndex((x) => x.slide === w.slide) === i)
    .map(({ resolved: _resolved, ...w }) => w);

  const end = session.endedAt ?? Date.now();
  return {
    code: session.code,
    course: getCourse(session.courseId)!,
    createdAt: session.createdAt,
    endedAt: session.endedAt,
    durationMin: Math.max(1, Math.round((end - session.createdAt) / 60000)),
    participants: { real: students.filter((s) => !s.simulated).length, simulated: students.filter((s) => s.simulated).length },
    signalParticipation: possible ? Math.min(1, given / possible) : 0,
    questionsAsked: session.questions.length,
    quizzes: { played: runs.length, correctRate: totalAnswers ? totalCorrect / totalAnswers : null },
    insights: { detected: entries.length, resolved: entries.filter((e) => e.status === 'resolved').length },
    hardestSlides,
    whatWorked,
    slideDifficulty: heat.map((h) => ({ slide: h.slide, difficultyRate: peak(h.slide, h.difficultyRate), respondents: h.ok + h.unsure + h.lost })),
    unansweredQuestions: session.questions
      .filter((q) => !q.answered)
      .sort((a, b) => b.votes.size - a.votes.size)
      .map((q) => ({ text: q.text, slide: q.slide, votes: q.votes.size })),
    quizResults,
  };
}
