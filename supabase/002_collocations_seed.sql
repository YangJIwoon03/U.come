-- Auto-generated from editorial_seed.json. No measured corpus frequencies.
BEGIN;
INSERT INTO public.collocation_words (lemma,part_of_speech) VALUES ('responsibility','noun') ON CONFLICT (lemma,part_of_speech) DO NOTHING;
INSERT INTO public.collocation_words (lemma,part_of_speech) VALUES ('take','verb') ON CONFLICT (lemma,part_of_speech) DO NOTHING;
INSERT INTO public.collocation_words (lemma,part_of_speech) VALUES ('accept','verb') ON CONFLICT (lemma,part_of_speech) DO NOTHING;
INSERT INTO public.collocation_words (lemma,part_of_speech) VALUES ('assume','verb') ON CONFLICT (lemma,part_of_speech) DO NOTHING;
INSERT INTO public.collocation_words (lemma,part_of_speech) VALUES ('for','preposition') ON CONFLICT (lemma,part_of_speech) DO NOTHING;
INSERT INTO public.collocation_words (lemma,part_of_speech) VALUES ('decision','noun') ON CONFLICT (lemma,part_of_speech) DO NOTHING;
INSERT INTO public.collocation_words (lemma,part_of_speech) VALUES ('make','verb') ON CONFLICT (lemma,part_of_speech) DO NOTHING;
INSERT INTO public.collocation_words (lemma,part_of_speech) VALUES ('reach','verb') ON CONFLICT (lemma,part_of_speech) DO NOTHING;
INSERT INTO public.collocation_words (lemma,part_of_speech) VALUES ('about','preposition') ON CONFLICT (lemma,part_of_speech) DO NOTHING;
INSERT INTO public.collocation_words (lemma,part_of_speech) VALUES ('care','noun') ON CONFLICT (lemma,part_of_speech) DO NOTHING;
INSERT INTO public.collocation_words (lemma,part_of_speech) VALUES ('of','preposition') ON CONFLICT (lemma,part_of_speech) DO NOTHING;
INSERT INTO public.collocation_words (lemma,part_of_speech) VALUES ('attention','noun') ON CONFLICT (lemma,part_of_speech) DO NOTHING;
INSERT INTO public.collocation_words (lemma,part_of_speech) VALUES ('pay','verb') ON CONFLICT (lemma,part_of_speech) DO NOTHING;
INSERT INTO public.collocation_words (lemma,part_of_speech) VALUES ('to','preposition') ON CONFLICT (lemma,part_of_speech) DO NOTHING;
INSERT INTO public.collocation_words (lemma,part_of_speech) VALUES ('risk','noun') ON CONFLICT (lemma,part_of_speech) DO NOTHING;
INSERT INTO public.collocation_words (lemma,part_of_speech) VALUES ('action','noun') ON CONFLICT (lemma,part_of_speech) DO NOTHING;
INSERT INTO public.collocation_words (lemma,part_of_speech) VALUES ('break','noun') ON CONFLICT (lemma,part_of_speech) DO NOTHING;
INSERT INTO public.collocation_words (lemma,part_of_speech) VALUES ('difference','noun') ON CONFLICT (lemma,part_of_speech) DO NOTHING;
INSERT INTO public.collocation_phrases (phrase,is_study_expression) VALUES ('responsibility',FALSE) ON CONFLICT (phrase) DO UPDATE SET is_study_expression=EXCLUDED.is_study_expression;
INSERT INTO public.collocation_phrases (phrase,is_study_expression) VALUES ('take',FALSE) ON CONFLICT (phrase) DO UPDATE SET is_study_expression=EXCLUDED.is_study_expression;
INSERT INTO public.collocation_phrases (phrase,is_study_expression) VALUES ('take responsibility',TRUE) ON CONFLICT (phrase) DO UPDATE SET is_study_expression=EXCLUDED.is_study_expression;
INSERT INTO public.collocation_phrases (phrase,is_study_expression) VALUES ('accept responsibility',TRUE) ON CONFLICT (phrase) DO UPDATE SET is_study_expression=EXCLUDED.is_study_expression;
INSERT INTO public.collocation_phrases (phrase,is_study_expression) VALUES ('assume responsibility',TRUE) ON CONFLICT (phrase) DO UPDATE SET is_study_expression=EXCLUDED.is_study_expression;
INSERT INTO public.collocation_phrases (phrase,is_study_expression) VALUES ('responsibility for',FALSE) ON CONFLICT (phrase) DO UPDATE SET is_study_expression=EXCLUDED.is_study_expression;
INSERT INTO public.collocation_phrases (phrase,is_study_expression) VALUES ('take responsibility for',TRUE) ON CONFLICT (phrase) DO UPDATE SET is_study_expression=EXCLUDED.is_study_expression;
INSERT INTO public.collocation_phrases (phrase,is_study_expression) VALUES ('decision',FALSE) ON CONFLICT (phrase) DO UPDATE SET is_study_expression=EXCLUDED.is_study_expression;
INSERT INTO public.collocation_phrases (phrase,is_study_expression) VALUES ('make',FALSE) ON CONFLICT (phrase) DO UPDATE SET is_study_expression=EXCLUDED.is_study_expression;
INSERT INTO public.collocation_phrases (phrase,is_study_expression) VALUES ('make a decision',TRUE) ON CONFLICT (phrase) DO UPDATE SET is_study_expression=EXCLUDED.is_study_expression;
INSERT INTO public.collocation_phrases (phrase,is_study_expression) VALUES ('reach a decision',TRUE) ON CONFLICT (phrase) DO UPDATE SET is_study_expression=EXCLUDED.is_study_expression;
INSERT INTO public.collocation_phrases (phrase,is_study_expression) VALUES ('make a decision about',FALSE) ON CONFLICT (phrase) DO UPDATE SET is_study_expression=EXCLUDED.is_study_expression;
INSERT INTO public.collocation_phrases (phrase,is_study_expression) VALUES ('care',FALSE) ON CONFLICT (phrase) DO UPDATE SET is_study_expression=EXCLUDED.is_study_expression;
INSERT INTO public.collocation_phrases (phrase,is_study_expression) VALUES ('take care',FALSE) ON CONFLICT (phrase) DO UPDATE SET is_study_expression=EXCLUDED.is_study_expression;
INSERT INTO public.collocation_phrases (phrase,is_study_expression) VALUES ('take care of',TRUE) ON CONFLICT (phrase) DO UPDATE SET is_study_expression=EXCLUDED.is_study_expression;
INSERT INTO public.collocation_phrases (phrase,is_study_expression) VALUES ('attention',FALSE) ON CONFLICT (phrase) DO UPDATE SET is_study_expression=EXCLUDED.is_study_expression;
INSERT INTO public.collocation_phrases (phrase,is_study_expression) VALUES ('pay attention',FALSE) ON CONFLICT (phrase) DO UPDATE SET is_study_expression=EXCLUDED.is_study_expression;
INSERT INTO public.collocation_phrases (phrase,is_study_expression) VALUES ('pay attention to',TRUE) ON CONFLICT (phrase) DO UPDATE SET is_study_expression=EXCLUDED.is_study_expression;
INSERT INTO public.collocation_phrases (phrase,is_study_expression) VALUES ('risk',FALSE) ON CONFLICT (phrase) DO UPDATE SET is_study_expression=EXCLUDED.is_study_expression;
INSERT INTO public.collocation_phrases (phrase,is_study_expression) VALUES ('take a risk',TRUE) ON CONFLICT (phrase) DO UPDATE SET is_study_expression=EXCLUDED.is_study_expression;
INSERT INTO public.collocation_phrases (phrase,is_study_expression) VALUES ('action',FALSE) ON CONFLICT (phrase) DO UPDATE SET is_study_expression=EXCLUDED.is_study_expression;
INSERT INTO public.collocation_phrases (phrase,is_study_expression) VALUES ('take action',TRUE) ON CONFLICT (phrase) DO UPDATE SET is_study_expression=EXCLUDED.is_study_expression;
INSERT INTO public.collocation_phrases (phrase,is_study_expression) VALUES ('break',FALSE) ON CONFLICT (phrase) DO UPDATE SET is_study_expression=EXCLUDED.is_study_expression;
INSERT INTO public.collocation_phrases (phrase,is_study_expression) VALUES ('take a break',TRUE) ON CONFLICT (phrase) DO UPDATE SET is_study_expression=EXCLUDED.is_study_expression;
INSERT INTO public.collocation_phrases (phrase,is_study_expression) VALUES ('difference',FALSE) ON CONFLICT (phrase) DO UPDATE SET is_study_expression=EXCLUDED.is_study_expression;
INSERT INTO public.collocation_phrases (phrase,is_study_expression) VALUES ('make a difference',TRUE) ON CONFLICT (phrase) DO UPDATE SET is_study_expression=EXCLUDED.is_study_expression;
INSERT INTO public.collocation_connections
            (source_phrase_id,added_word_id,direction,result_phrase_id,editorial_priority)
        SELECT s.id,w.id,'left',t.id,1
        FROM public.collocation_phrases s,public.collocation_words w,public.collocation_phrases t
        WHERE s.phrase='responsibility' AND w.lemma='take' AND w.part_of_speech='verb' AND t.phrase='take responsibility'
        ON CONFLICT (source_phrase_id,added_word_id,direction,result_phrase_id) DO NOTHING;
INSERT INTO public.collocation_connections
            (source_phrase_id,added_word_id,direction,result_phrase_id,editorial_priority)
        SELECT s.id,w.id,'left',t.id,2
        FROM public.collocation_phrases s,public.collocation_words w,public.collocation_phrases t
        WHERE s.phrase='responsibility' AND w.lemma='accept' AND w.part_of_speech='verb' AND t.phrase='accept responsibility'
        ON CONFLICT (source_phrase_id,added_word_id,direction,result_phrase_id) DO NOTHING;
INSERT INTO public.collocation_connections
            (source_phrase_id,added_word_id,direction,result_phrase_id,editorial_priority)
        SELECT s.id,w.id,'left',t.id,3
        FROM public.collocation_phrases s,public.collocation_words w,public.collocation_phrases t
        WHERE s.phrase='responsibility' AND w.lemma='assume' AND w.part_of_speech='verb' AND t.phrase='assume responsibility'
        ON CONFLICT (source_phrase_id,added_word_id,direction,result_phrase_id) DO NOTHING;
INSERT INTO public.collocation_connections
            (source_phrase_id,added_word_id,direction,result_phrase_id,editorial_priority)
        SELECT s.id,w.id,'right',t.id,1
        FROM public.collocation_phrases s,public.collocation_words w,public.collocation_phrases t
        WHERE s.phrase='responsibility' AND w.lemma='for' AND w.part_of_speech='preposition' AND t.phrase='responsibility for'
        ON CONFLICT (source_phrase_id,added_word_id,direction,result_phrase_id) DO NOTHING;
INSERT INTO public.collocation_connections
            (source_phrase_id,added_word_id,direction,result_phrase_id,editorial_priority)
        SELECT s.id,w.id,'right',t.id,1
        FROM public.collocation_phrases s,public.collocation_words w,public.collocation_phrases t
        WHERE s.phrase='take' AND w.lemma='responsibility' AND w.part_of_speech='noun' AND t.phrase='take responsibility'
        ON CONFLICT (source_phrase_id,added_word_id,direction,result_phrase_id) DO NOTHING;
INSERT INTO public.collocation_connections
            (source_phrase_id,added_word_id,direction,result_phrase_id,editorial_priority)
        SELECT s.id,w.id,'right',t.id,1
        FROM public.collocation_phrases s,public.collocation_words w,public.collocation_phrases t
        WHERE s.phrase='take responsibility' AND w.lemma='for' AND w.part_of_speech='preposition' AND t.phrase='take responsibility for'
        ON CONFLICT (source_phrase_id,added_word_id,direction,result_phrase_id) DO NOTHING;
INSERT INTO public.collocation_connections
            (source_phrase_id,added_word_id,direction,result_phrase_id,editorial_priority)
        SELECT s.id,w.id,'left',t.id,1
        FROM public.collocation_phrases s,public.collocation_words w,public.collocation_phrases t
        WHERE s.phrase='responsibility for' AND w.lemma='take' AND w.part_of_speech='verb' AND t.phrase='take responsibility for'
        ON CONFLICT (source_phrase_id,added_word_id,direction,result_phrase_id) DO NOTHING;
INSERT INTO public.collocation_connections
            (source_phrase_id,added_word_id,direction,result_phrase_id,editorial_priority)
        SELECT s.id,w.id,'left',t.id,1
        FROM public.collocation_phrases s,public.collocation_words w,public.collocation_phrases t
        WHERE s.phrase='decision' AND w.lemma='make' AND w.part_of_speech='verb' AND t.phrase='make a decision'
        ON CONFLICT (source_phrase_id,added_word_id,direction,result_phrase_id) DO NOTHING;
INSERT INTO public.collocation_connections
            (source_phrase_id,added_word_id,direction,result_phrase_id,editorial_priority)
        SELECT s.id,w.id,'left',t.id,2
        FROM public.collocation_phrases s,public.collocation_words w,public.collocation_phrases t
        WHERE s.phrase='decision' AND w.lemma='reach' AND w.part_of_speech='verb' AND t.phrase='reach a decision'
        ON CONFLICT (source_phrase_id,added_word_id,direction,result_phrase_id) DO NOTHING;
INSERT INTO public.collocation_connections
            (source_phrase_id,added_word_id,direction,result_phrase_id,editorial_priority)
        SELECT s.id,w.id,'right',t.id,1
        FROM public.collocation_phrases s,public.collocation_words w,public.collocation_phrases t
        WHERE s.phrase='make' AND w.lemma='decision' AND w.part_of_speech='noun' AND t.phrase='make a decision'
        ON CONFLICT (source_phrase_id,added_word_id,direction,result_phrase_id) DO NOTHING;
INSERT INTO public.collocation_connections
            (source_phrase_id,added_word_id,direction,result_phrase_id,editorial_priority)
        SELECT s.id,w.id,'right',t.id,1
        FROM public.collocation_phrases s,public.collocation_words w,public.collocation_phrases t
        WHERE s.phrase='make a decision' AND w.lemma='about' AND w.part_of_speech='preposition' AND t.phrase='make a decision about'
        ON CONFLICT (source_phrase_id,added_word_id,direction,result_phrase_id) DO NOTHING;
INSERT INTO public.collocation_connections
            (source_phrase_id,added_word_id,direction,result_phrase_id,editorial_priority)
        SELECT s.id,w.id,'left',t.id,1
        FROM public.collocation_phrases s,public.collocation_words w,public.collocation_phrases t
        WHERE s.phrase='care' AND w.lemma='take' AND w.part_of_speech='verb' AND t.phrase='take care'
        ON CONFLICT (source_phrase_id,added_word_id,direction,result_phrase_id) DO NOTHING;
INSERT INTO public.collocation_connections
            (source_phrase_id,added_word_id,direction,result_phrase_id,editorial_priority)
        SELECT s.id,w.id,'right',t.id,1
        FROM public.collocation_phrases s,public.collocation_words w,public.collocation_phrases t
        WHERE s.phrase='take care' AND w.lemma='of' AND w.part_of_speech='preposition' AND t.phrase='take care of'
        ON CONFLICT (source_phrase_id,added_word_id,direction,result_phrase_id) DO NOTHING;
INSERT INTO public.collocation_connections
            (source_phrase_id,added_word_id,direction,result_phrase_id,editorial_priority)
        SELECT s.id,w.id,'right',t.id,2
        FROM public.collocation_phrases s,public.collocation_words w,public.collocation_phrases t
        WHERE s.phrase='take' AND w.lemma='care' AND w.part_of_speech='noun' AND t.phrase='take care'
        ON CONFLICT (source_phrase_id,added_word_id,direction,result_phrase_id) DO NOTHING;
INSERT INTO public.collocation_connections
            (source_phrase_id,added_word_id,direction,result_phrase_id,editorial_priority)
        SELECT s.id,w.id,'left',t.id,1
        FROM public.collocation_phrases s,public.collocation_words w,public.collocation_phrases t
        WHERE s.phrase='attention' AND w.lemma='pay' AND w.part_of_speech='verb' AND t.phrase='pay attention'
        ON CONFLICT (source_phrase_id,added_word_id,direction,result_phrase_id) DO NOTHING;
INSERT INTO public.collocation_connections
            (source_phrase_id,added_word_id,direction,result_phrase_id,editorial_priority)
        SELECT s.id,w.id,'right',t.id,1
        FROM public.collocation_phrases s,public.collocation_words w,public.collocation_phrases t
        WHERE s.phrase='pay attention' AND w.lemma='to' AND w.part_of_speech='preposition' AND t.phrase='pay attention to'
        ON CONFLICT (source_phrase_id,added_word_id,direction,result_phrase_id) DO NOTHING;
INSERT INTO public.collocation_connections
            (source_phrase_id,added_word_id,direction,result_phrase_id,editorial_priority)
        SELECT s.id,w.id,'left',t.id,1
        FROM public.collocation_phrases s,public.collocation_words w,public.collocation_phrases t
        WHERE s.phrase='risk' AND w.lemma='take' AND w.part_of_speech='verb' AND t.phrase='take a risk'
        ON CONFLICT (source_phrase_id,added_word_id,direction,result_phrase_id) DO NOTHING;
INSERT INTO public.collocation_connections
            (source_phrase_id,added_word_id,direction,result_phrase_id,editorial_priority)
        SELECT s.id,w.id,'left',t.id,1
        FROM public.collocation_phrases s,public.collocation_words w,public.collocation_phrases t
        WHERE s.phrase='action' AND w.lemma='take' AND w.part_of_speech='verb' AND t.phrase='take action'
        ON CONFLICT (source_phrase_id,added_word_id,direction,result_phrase_id) DO NOTHING;
INSERT INTO public.collocation_connections
            (source_phrase_id,added_word_id,direction,result_phrase_id,editorial_priority)
        SELECT s.id,w.id,'left',t.id,1
        FROM public.collocation_phrases s,public.collocation_words w,public.collocation_phrases t
        WHERE s.phrase='break' AND w.lemma='take' AND w.part_of_speech='verb' AND t.phrase='take a break'
        ON CONFLICT (source_phrase_id,added_word_id,direction,result_phrase_id) DO NOTHING;
INSERT INTO public.collocation_connections
            (source_phrase_id,added_word_id,direction,result_phrase_id,editorial_priority)
        SELECT s.id,w.id,'left',t.id,1
        FROM public.collocation_phrases s,public.collocation_words w,public.collocation_phrases t
        WHERE s.phrase='difference' AND w.lemma='make' AND w.part_of_speech='verb' AND t.phrase='make a difference'
        ON CONFLICT (source_phrase_id,added_word_id,direction,result_phrase_id) DO NOTHING;
INSERT INTO public.collocation_connections
            (source_phrase_id,added_word_id,direction,result_phrase_id,editorial_priority)
        SELECT s.id,w.id,'right',t.id,3
        FROM public.collocation_phrases s,public.collocation_words w,public.collocation_phrases t
        WHERE s.phrase='take' AND w.lemma='risk' AND w.part_of_speech='noun' AND t.phrase='take a risk'
        ON CONFLICT (source_phrase_id,added_word_id,direction,result_phrase_id) DO NOTHING;
INSERT INTO public.collocation_connections
            (source_phrase_id,added_word_id,direction,result_phrase_id,editorial_priority)
        SELECT s.id,w.id,'right',t.id,4
        FROM public.collocation_phrases s,public.collocation_words w,public.collocation_phrases t
        WHERE s.phrase='take' AND w.lemma='action' AND w.part_of_speech='noun' AND t.phrase='take action'
        ON CONFLICT (source_phrase_id,added_word_id,direction,result_phrase_id) DO NOTHING;
INSERT INTO public.collocation_connections
            (source_phrase_id,added_word_id,direction,result_phrase_id,editorial_priority)
        SELECT s.id,w.id,'right',t.id,5
        FROM public.collocation_phrases s,public.collocation_words w,public.collocation_phrases t
        WHERE s.phrase='take' AND w.lemma='break' AND w.part_of_speech='noun' AND t.phrase='take a break'
        ON CONFLICT (source_phrase_id,added_word_id,direction,result_phrase_id) DO NOTHING;
INSERT INTO public.collocation_connections
            (source_phrase_id,added_word_id,direction,result_phrase_id,editorial_priority)
        SELECT s.id,w.id,'right',t.id,2
        FROM public.collocation_phrases s,public.collocation_words w,public.collocation_phrases t
        WHERE s.phrase='make' AND w.lemma='difference' AND w.part_of_speech='noun' AND t.phrase='make a difference'
        ON CONFLICT (source_phrase_id,added_word_id,direction,result_phrase_id) DO NOTHING;
INSERT INTO public.collocation_definitions
          (phrase_id,definition_en,meaning_ko,difficulty,practicality)
          SELECT id,'To accept a duty or acknowledge that something is your responsibility.','책임을 지다',42,89
          FROM public.collocation_phrases WHERE phrase='take responsibility'
          ON CONFLICT (phrase_id) DO UPDATE SET definition_en=EXCLUDED.definition_en,
          meaning_ko=EXCLUDED.meaning_ko,difficulty=EXCLUDED.difficulty,practicality=EXCLUDED.practicality;
INSERT INTO public.collocation_examples(phrase_id,sentence_en,translation_ko)
            SELECT id,'I will take responsibility for what happened.','무슨 일이 일어났는지에 대한 책임을 내가 지겠다.' FROM public.collocation_phrases WHERE phrase='take responsibility'
            ON CONFLICT (phrase_id,sentence_en) DO NOTHING;
INSERT INTO public.collocation_definitions
          (phrase_id,definition_en,meaning_ko,difficulty,practicality)
          SELECT id,'To accept a duty or accountability for something.','~에 대한 책임을 지다',44,89
          FROM public.collocation_phrases WHERE phrase='take responsibility for'
          ON CONFLICT (phrase_id) DO UPDATE SET definition_en=EXCLUDED.definition_en,
          meaning_ko=EXCLUDED.meaning_ko,difficulty=EXCLUDED.difficulty,practicality=EXCLUDED.practicality;
INSERT INTO public.collocation_examples(phrase_id,sentence_en,translation_ko)
            SELECT id,'She took responsibility for the mistake.','그녀는 그 실수에 대한 책임을 졌다.' FROM public.collocation_phrases WHERE phrase='take responsibility for'
            ON CONFLICT (phrase_id,sentence_en) DO NOTHING;
INSERT INTO public.collocation_examples(phrase_id,sentence_en,translation_ko)
            SELECT id,'He took responsibility for organizing the event.','그는 행사 준비를 맡았다.' FROM public.collocation_phrases WHERE phrase='take responsibility for'
            ON CONFLICT (phrase_id,sentence_en) DO NOTHING;
INSERT INTO public.collocation_definitions
          (phrase_id,definition_en,meaning_ko,difficulty,practicality)
          SELECT id,'To acknowledge that a duty or fault is yours.','책임을 인정하다',45,78
          FROM public.collocation_phrases WHERE phrase='accept responsibility'
          ON CONFLICT (phrase_id) DO UPDATE SET definition_en=EXCLUDED.definition_en,
          meaning_ko=EXCLUDED.meaning_ko,difficulty=EXCLUDED.difficulty,practicality=EXCLUDED.practicality;
INSERT INTO public.collocation_examples(phrase_id,sentence_en,translation_ko)
            SELECT id,'He accepted responsibility for the error.','그는 그 오류에 대한 책임을 인정했다.' FROM public.collocation_phrases WHERE phrase='accept responsibility'
            ON CONFLICT (phrase_id,sentence_en) DO NOTHING;
INSERT INTO public.collocation_definitions
          (phrase_id,definition_en,meaning_ko,difficulty,practicality)
          SELECT id,'To begin to take charge of a duty or task.','책임을 맡다',52,68
          FROM public.collocation_phrases WHERE phrase='assume responsibility'
          ON CONFLICT (phrase_id) DO UPDATE SET definition_en=EXCLUDED.definition_en,
          meaning_ko=EXCLUDED.meaning_ko,difficulty=EXCLUDED.difficulty,practicality=EXCLUDED.practicality;
INSERT INTO public.collocation_examples(phrase_id,sentence_en,translation_ko)
            SELECT id,'She assumed responsibility for the new project.','그녀는 새 프로젝트를 맡았다.' FROM public.collocation_phrases WHERE phrase='assume responsibility'
            ON CONFLICT (phrase_id,sentence_en) DO NOTHING;
INSERT INTO public.collocation_definitions
          (phrase_id,definition_en,meaning_ko,difficulty,practicality)
          SELECT id,'To choose what to do after considering options.','결정을 내리다',32,94
          FROM public.collocation_phrases WHERE phrase='make a decision'
          ON CONFLICT (phrase_id) DO UPDATE SET definition_en=EXCLUDED.definition_en,
          meaning_ko=EXCLUDED.meaning_ko,difficulty=EXCLUDED.difficulty,practicality=EXCLUDED.practicality;
INSERT INTO public.collocation_examples(phrase_id,sentence_en,translation_ko)
            SELECT id,'We need to make a decision today.','우리는 오늘 결정을 내려야 한다.' FROM public.collocation_phrases WHERE phrase='make a decision'
            ON CONFLICT (phrase_id,sentence_en) DO NOTHING;
INSERT INTO public.collocation_definitions
          (phrase_id,definition_en,meaning_ko,difficulty,practicality)
          SELECT id,'To arrive at a choice after considering something.','결론에 도달하다, 결정을 내리다',47,72
          FROM public.collocation_phrases WHERE phrase='reach a decision'
          ON CONFLICT (phrase_id) DO UPDATE SET definition_en=EXCLUDED.definition_en,
          meaning_ko=EXCLUDED.meaning_ko,difficulty=EXCLUDED.difficulty,practicality=EXCLUDED.practicality;
INSERT INTO public.collocation_examples(phrase_id,sentence_en,translation_ko)
            SELECT id,'The committee reached a decision after the meeting.','위원회는 회의 후 결정을 내렸다.' FROM public.collocation_phrases WHERE phrase='reach a decision'
            ON CONFLICT (phrase_id,sentence_en) DO NOTHING;
INSERT INTO public.collocation_definitions
          (phrase_id,definition_en,meaning_ko,difficulty,practicality)
          SELECT id,'To look after someone or something, or to deal with a task.','~을 돌보다, ~을 처리하다',31,93
          FROM public.collocation_phrases WHERE phrase='take care of'
          ON CONFLICT (phrase_id) DO UPDATE SET definition_en=EXCLUDED.definition_en,
          meaning_ko=EXCLUDED.meaning_ko,difficulty=EXCLUDED.difficulty,practicality=EXCLUDED.practicality;
INSERT INTO public.collocation_examples(phrase_id,sentence_en,translation_ko)
            SELECT id,'I''ll take care of the problem.','그 문제는 내가 처리할게.' FROM public.collocation_phrases WHERE phrase='take care of'
            ON CONFLICT (phrase_id,sentence_en) DO NOTHING;
INSERT INTO public.collocation_definitions
          (phrase_id,definition_en,meaning_ko,difficulty,practicality)
          SELECT id,'To focus on something carefully.','~에 주의를 기울이다',35,90
          FROM public.collocation_phrases WHERE phrase='pay attention to'
          ON CONFLICT (phrase_id) DO UPDATE SET definition_en=EXCLUDED.definition_en,
          meaning_ko=EXCLUDED.meaning_ko,difficulty=EXCLUDED.difficulty,practicality=EXCLUDED.practicality;
INSERT INTO public.collocation_examples(phrase_id,sentence_en,translation_ko)
            SELECT id,'Pay attention to the instructions.','설명에 주의를 기울여.' FROM public.collocation_phrases WHERE phrase='pay attention to'
            ON CONFLICT (phrase_id,sentence_en) DO NOTHING;
INSERT INTO public.collocation_definitions
          (phrase_id,definition_en,meaning_ko,difficulty,practicality)
          SELECT id,'To do something despite a chance of loss or failure.','위험을 감수하다',35,79
          FROM public.collocation_phrases WHERE phrase='take a risk'
          ON CONFLICT (phrase_id) DO UPDATE SET definition_en=EXCLUDED.definition_en,
          meaning_ko=EXCLUDED.meaning_ko,difficulty=EXCLUDED.difficulty,practicality=EXCLUDED.practicality;
INSERT INTO public.collocation_examples(phrase_id,sentence_en,translation_ko)
            SELECT id,'Sometimes you have to take a risk.','때로는 위험을 감수해야 한다.' FROM public.collocation_phrases WHERE phrase='take a risk'
            ON CONFLICT (phrase_id,sentence_en) DO NOTHING;
INSERT INTO public.collocation_definitions
          (phrase_id,definition_en,meaning_ko,difficulty,practicality)
          SELECT id,'To do something to solve a problem or change a situation.','조치를 취하다, 행동에 나서다',38,84
          FROM public.collocation_phrases WHERE phrase='take action'
          ON CONFLICT (phrase_id) DO UPDATE SET definition_en=EXCLUDED.definition_en,
          meaning_ko=EXCLUDED.meaning_ko,difficulty=EXCLUDED.difficulty,practicality=EXCLUDED.practicality;
INSERT INTO public.collocation_examples(phrase_id,sentence_en,translation_ko)
            SELECT id,'We should take action before it gets worse.','상황이 악화되기 전에 조치를 취해야 해.' FROM public.collocation_phrases WHERE phrase='take action'
            ON CONFLICT (phrase_id,sentence_en) DO NOTHING;
INSERT INTO public.collocation_definitions
          (phrase_id,definition_en,meaning_ko,difficulty,practicality)
          SELECT id,'To stop working or doing something for a short rest.','잠깐 쉬다',26,93
          FROM public.collocation_phrases WHERE phrase='take a break'
          ON CONFLICT (phrase_id) DO UPDATE SET definition_en=EXCLUDED.definition_en,
          meaning_ko=EXCLUDED.meaning_ko,difficulty=EXCLUDED.difficulty,practicality=EXCLUDED.practicality;
INSERT INTO public.collocation_examples(phrase_id,sentence_en,translation_ko)
            SELECT id,'Let''s take a break for ten minutes.','10분간 쉬자.' FROM public.collocation_phrases WHERE phrase='take a break'
            ON CONFLICT (phrase_id,sentence_en) DO NOTHING;
INSERT INTO public.collocation_definitions
          (phrase_id,definition_en,meaning_ko,difficulty,practicality)
          SELECT id,'To have an effect on a situation or result.','변화를 만들다, 영향을 미치다',38,85
          FROM public.collocation_phrases WHERE phrase='make a difference'
          ON CONFLICT (phrase_id) DO UPDATE SET definition_en=EXCLUDED.definition_en,
          meaning_ko=EXCLUDED.meaning_ko,difficulty=EXCLUDED.difficulty,practicality=EXCLUDED.practicality;
INSERT INTO public.collocation_examples(phrase_id,sentence_en,translation_ko)
            SELECT id,'Your help really made a difference.','네 도움이 정말 큰 힘이 됐어.' FROM public.collocation_phrases WHERE phrase='make a difference'
            ON CONFLICT (phrase_id,sentence_en) DO NOTHING;
COMMIT;
