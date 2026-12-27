-- Additive editorial collocation seed: permission family, no corpus frequency claims.
-- No existing collocations or user profiles are deleted or overwritten.
BEGIN;
INSERT INTO public.collocation_words(lemma,part_of_speech) VALUES ('permission','noun') ON CONFLICT (lemma,part_of_speech) DO NOTHING;
INSERT INTO public.collocation_words(lemma,part_of_speech) VALUES ('get','verb') ON CONFLICT (lemma,part_of_speech) DO NOTHING;
INSERT INTO public.collocation_words(lemma,part_of_speech) VALUES ('ask for','verb phrase') ON CONFLICT (lemma,part_of_speech) DO NOTHING;
INSERT INTO public.collocation_words(lemma,part_of_speech) VALUES ('obtain','verb') ON CONFLICT (lemma,part_of_speech) DO NOTHING;
INSERT INTO public.collocation_words(lemma,part_of_speech) VALUES ('seek','verb') ON CONFLICT (lemma,part_of_speech) DO NOTHING;
INSERT INTO public.collocation_words(lemma,part_of_speech) VALUES ('request','verb') ON CONFLICT (lemma,part_of_speech) DO NOTHING;
INSERT INTO public.collocation_words(lemma,part_of_speech) VALUES ('grant','verb') ON CONFLICT (lemma,part_of_speech) DO NOTHING;
INSERT INTO public.collocation_words(lemma,part_of_speech) VALUES ('give','verb') ON CONFLICT (lemma,part_of_speech) DO NOTHING;
INSERT INTO public.collocation_words(lemma,part_of_speech) VALUES ('with','preposition') ON CONFLICT (lemma,part_of_speech) DO NOTHING;
INSERT INTO public.collocation_words(lemma,part_of_speech) VALUES ('from','preposition') ON CONFLICT (lemma,part_of_speech) DO NOTHING;
INSERT INTO public.collocation_phrases(phrase,is_study_expression) VALUES ('permission',FALSE) ON CONFLICT (phrase) DO NOTHING;
INSERT INTO public.collocation_phrases(phrase,is_study_expression) VALUES ('get',FALSE) ON CONFLICT (phrase) DO NOTHING;
INSERT INTO public.collocation_phrases(phrase,is_study_expression) VALUES ('ask for',FALSE) ON CONFLICT (phrase) DO NOTHING;
INSERT INTO public.collocation_phrases(phrase,is_study_expression) VALUES ('get permission',TRUE) ON CONFLICT (phrase) DO NOTHING;
INSERT INTO public.collocation_phrases(phrase,is_study_expression) VALUES ('ask for permission',TRUE) ON CONFLICT (phrase) DO NOTHING;
INSERT INTO public.collocation_phrases(phrase,is_study_expression) VALUES ('obtain permission',TRUE) ON CONFLICT (phrase) DO NOTHING;
INSERT INTO public.collocation_phrases(phrase,is_study_expression) VALUES ('seek permission',TRUE) ON CONFLICT (phrase) DO NOTHING;
INSERT INTO public.collocation_phrases(phrase,is_study_expression) VALUES ('request permission',TRUE) ON CONFLICT (phrase) DO NOTHING;
INSERT INTO public.collocation_phrases(phrase,is_study_expression) VALUES ('grant permission',TRUE) ON CONFLICT (phrase) DO NOTHING;
INSERT INTO public.collocation_phrases(phrase,is_study_expression) VALUES ('give permission',TRUE) ON CONFLICT (phrase) DO NOTHING;
INSERT INTO public.collocation_phrases(phrase,is_study_expression) VALUES ('permission to',TRUE) ON CONFLICT (phrase) DO NOTHING;
INSERT INTO public.collocation_phrases(phrase,is_study_expression) VALUES ('permission from',TRUE) ON CONFLICT (phrase) DO NOTHING;
INSERT INTO public.collocation_phrases(phrase,is_study_expression) VALUES ('permission for',TRUE) ON CONFLICT (phrase) DO NOTHING;
INSERT INTO public.collocation_phrases(phrase,is_study_expression) VALUES ('with permission',TRUE) ON CONFLICT (phrase) DO NOTHING;
INSERT INTO public.collocation_connections(source_phrase_id,added_word_id,direction,result_phrase_id,editorial_priority)
  SELECT s.id,w.id,'left',t.id,1
  FROM public.collocation_phrases s,public.collocation_words w,public.collocation_phrases t
  WHERE s.phrase='permission' AND w.lemma='get' AND w.part_of_speech='verb' AND t.phrase='get permission'
  ON CONFLICT (source_phrase_id,added_word_id,direction,result_phrase_id) DO NOTHING;
INSERT INTO public.collocation_connections(source_phrase_id,added_word_id,direction,result_phrase_id,editorial_priority)
  SELECT s.id,w.id,'left',t.id,2
  FROM public.collocation_phrases s,public.collocation_words w,public.collocation_phrases t
  WHERE s.phrase='permission' AND w.lemma='ask for' AND w.part_of_speech='verb phrase' AND t.phrase='ask for permission'
  ON CONFLICT (source_phrase_id,added_word_id,direction,result_phrase_id) DO NOTHING;
INSERT INTO public.collocation_connections(source_phrase_id,added_word_id,direction,result_phrase_id,editorial_priority)
  SELECT s.id,w.id,'left',t.id,3
  FROM public.collocation_phrases s,public.collocation_words w,public.collocation_phrases t
  WHERE s.phrase='permission' AND w.lemma='obtain' AND w.part_of_speech='verb' AND t.phrase='obtain permission'
  ON CONFLICT (source_phrase_id,added_word_id,direction,result_phrase_id) DO NOTHING;
INSERT INTO public.collocation_connections(source_phrase_id,added_word_id,direction,result_phrase_id,editorial_priority)
  SELECT s.id,w.id,'left',t.id,4
  FROM public.collocation_phrases s,public.collocation_words w,public.collocation_phrases t
  WHERE s.phrase='permission' AND w.lemma='seek' AND w.part_of_speech='verb' AND t.phrase='seek permission'
  ON CONFLICT (source_phrase_id,added_word_id,direction,result_phrase_id) DO NOTHING;
INSERT INTO public.collocation_connections(source_phrase_id,added_word_id,direction,result_phrase_id,editorial_priority)
  SELECT s.id,w.id,'left',t.id,5
  FROM public.collocation_phrases s,public.collocation_words w,public.collocation_phrases t
  WHERE s.phrase='permission' AND w.lemma='request' AND w.part_of_speech='verb' AND t.phrase='request permission'
  ON CONFLICT (source_phrase_id,added_word_id,direction,result_phrase_id) DO NOTHING;
INSERT INTO public.collocation_connections(source_phrase_id,added_word_id,direction,result_phrase_id,editorial_priority)
  SELECT s.id,w.id,'left',t.id,6
  FROM public.collocation_phrases s,public.collocation_words w,public.collocation_phrases t
  WHERE s.phrase='permission' AND w.lemma='grant' AND w.part_of_speech='verb' AND t.phrase='grant permission'
  ON CONFLICT (source_phrase_id,added_word_id,direction,result_phrase_id) DO NOTHING;
INSERT INTO public.collocation_connections(source_phrase_id,added_word_id,direction,result_phrase_id,editorial_priority)
  SELECT s.id,w.id,'left',t.id,7
  FROM public.collocation_phrases s,public.collocation_words w,public.collocation_phrases t
  WHERE s.phrase='permission' AND w.lemma='give' AND w.part_of_speech='verb' AND t.phrase='give permission'
  ON CONFLICT (source_phrase_id,added_word_id,direction,result_phrase_id) DO NOTHING;
INSERT INTO public.collocation_connections(source_phrase_id,added_word_id,direction,result_phrase_id,editorial_priority)
  SELECT s.id,w.id,'right',t.id,1
  FROM public.collocation_phrases s,public.collocation_words w,public.collocation_phrases t
  WHERE s.phrase='permission' AND w.lemma='to' AND w.part_of_speech='preposition' AND t.phrase='permission to'
  ON CONFLICT (source_phrase_id,added_word_id,direction,result_phrase_id) DO NOTHING;
INSERT INTO public.collocation_connections(source_phrase_id,added_word_id,direction,result_phrase_id,editorial_priority)
  SELECT s.id,w.id,'right',t.id,2
  FROM public.collocation_phrases s,public.collocation_words w,public.collocation_phrases t
  WHERE s.phrase='permission' AND w.lemma='from' AND w.part_of_speech='preposition' AND t.phrase='permission from'
  ON CONFLICT (source_phrase_id,added_word_id,direction,result_phrase_id) DO NOTHING;
INSERT INTO public.collocation_connections(source_phrase_id,added_word_id,direction,result_phrase_id,editorial_priority)
  SELECT s.id,w.id,'right',t.id,3
  FROM public.collocation_phrases s,public.collocation_words w,public.collocation_phrases t
  WHERE s.phrase='permission' AND w.lemma='for' AND w.part_of_speech='preposition' AND t.phrase='permission for'
  ON CONFLICT (source_phrase_id,added_word_id,direction,result_phrase_id) DO NOTHING;
INSERT INTO public.collocation_connections(source_phrase_id,added_word_id,direction,result_phrase_id,editorial_priority)
  SELECT s.id,w.id,'left',t.id,8
  FROM public.collocation_phrases s,public.collocation_words w,public.collocation_phrases t
  WHERE s.phrase='permission' AND w.lemma='with' AND w.part_of_speech='preposition' AND t.phrase='with permission'
  ON CONFLICT (source_phrase_id,added_word_id,direction,result_phrase_id) DO NOTHING;
INSERT INTO public.collocation_connections(source_phrase_id,added_word_id,direction,result_phrase_id,editorial_priority)
  SELECT s.id,w.id,'right',t.id,1
  FROM public.collocation_phrases s,public.collocation_words w,public.collocation_phrases t
  WHERE s.phrase='get' AND w.lemma='permission' AND w.part_of_speech='noun' AND t.phrase='get permission'
  ON CONFLICT (source_phrase_id,added_word_id,direction,result_phrase_id) DO NOTHING;
INSERT INTO public.collocation_connections(source_phrase_id,added_word_id,direction,result_phrase_id,editorial_priority)
  SELECT s.id,w.id,'right',t.id,1
  FROM public.collocation_phrases s,public.collocation_words w,public.collocation_phrases t
  WHERE s.phrase='ask for' AND w.lemma='permission' AND w.part_of_speech='noun' AND t.phrase='ask for permission'
  ON CONFLICT (source_phrase_id,added_word_id,direction,result_phrase_id) DO NOTHING;
INSERT INTO public.collocation_definitions(phrase_id,definition_en,meaning_ko,difficulty,practicality)
  SELECT id,'To receive approval or authorization to do something.','허가를 받다',29,91 FROM public.collocation_phrases WHERE phrase='get permission'
  ON CONFLICT (phrase_id) DO NOTHING;
INSERT INTO public.collocation_examples(phrase_id,sentence_en,translation_ko)
  SELECT id,'You need to get permission before entering.','들어가기 전에 허가를 받아야 한다.' FROM public.collocation_phrases WHERE phrase='get permission'
  ON CONFLICT (phrase_id,sentence_en) DO NOTHING;
INSERT INTO public.collocation_definitions(phrase_id,definition_en,meaning_ko,difficulty,practicality)
  SELECT id,'To request approval before taking an action.','허락을 구하다',33,94 FROM public.collocation_phrases WHERE phrase='ask for permission'
  ON CONFLICT (phrase_id) DO NOTHING;
INSERT INTO public.collocation_examples(phrase_id,sentence_en,translation_ko)
  SELECT id,'Please ask for permission before using the equipment.','장비를 사용하기 전에 허락을 구하세요.' FROM public.collocation_phrases WHERE phrase='ask for permission'
  ON CONFLICT (phrase_id,sentence_en) DO NOTHING;
INSERT INTO public.collocation_definitions(phrase_id,definition_en,meaning_ko,difficulty,practicality)
  SELECT id,'To formally secure approval, often from an authority.','(공식적인) 허가를 받다',45,75 FROM public.collocation_phrases WHERE phrase='obtain permission'
  ON CONFLICT (phrase_id) DO NOTHING;
INSERT INTO public.collocation_examples(phrase_id,sentence_en,translation_ko)
  SELECT id,'We obtained permission to use the images.','우리는 그 이미지들을 사용할 허가를 받았다.' FROM public.collocation_phrases WHERE phrase='obtain permission'
  ON CONFLICT (phrase_id,sentence_en) DO NOTHING;
INSERT INTO public.collocation_definitions(phrase_id,definition_en,meaning_ko,difficulty,practicality)
  SELECT id,'To try to gain approval or authorization.','허가를 구하다',47,68 FROM public.collocation_phrases WHERE phrase='seek permission'
  ON CONFLICT (phrase_id) DO NOTHING;
INSERT INTO public.collocation_examples(phrase_id,sentence_en,translation_ko)
  SELECT id,'The researchers sought permission to publish the data.','연구자들은 데이터를 공개할 허가를 구했다.' FROM public.collocation_phrases WHERE phrase='seek permission'
  ON CONFLICT (phrase_id,sentence_en) DO NOTHING;
INSERT INTO public.collocation_definitions(phrase_id,definition_en,meaning_ko,difficulty,practicality)
  SELECT id,'To formally ask for authorization.','허가를 요청하다',37,76 FROM public.collocation_phrases WHERE phrase='request permission'
  ON CONFLICT (phrase_id) DO NOTHING;
INSERT INTO public.collocation_examples(phrase_id,sentence_en,translation_ko)
  SELECT id,'Employees must request permission to work remotely.','직원은 재택근무 허가를 요청해야 한다.' FROM public.collocation_phrases WHERE phrase='request permission'
  ON CONFLICT (phrase_id,sentence_en) DO NOTHING;
INSERT INTO public.collocation_definitions(phrase_id,definition_en,meaning_ko,difficulty,practicality)
  SELECT id,'To officially allow someone to do something.','허가를 내주다',38,84 FROM public.collocation_phrases WHERE phrase='grant permission'
  ON CONFLICT (phrase_id) DO NOTHING;
INSERT INTO public.collocation_examples(phrase_id,sentence_en,translation_ko)
  SELECT id,'The school granted permission for the trip.','학교는 그 여행을 허가했다.' FROM public.collocation_phrases WHERE phrase='grant permission'
  ON CONFLICT (phrase_id,sentence_en) DO NOTHING;
INSERT INTO public.collocation_definitions(phrase_id,definition_en,meaning_ko,difficulty,practicality)
  SELECT id,'To allow someone to do something.','허락해 주다',27,88 FROM public.collocation_phrases WHERE phrase='give permission'
  ON CONFLICT (phrase_id) DO NOTHING;
INSERT INTO public.collocation_examples(phrase_id,sentence_en,translation_ko)
  SELECT id,'Her parents gave permission for the visit.','부모님이 그 방문을 허락했다.' FROM public.collocation_phrases WHERE phrase='give permission'
  ON CONFLICT (phrase_id,sentence_en) DO NOTHING;
INSERT INTO public.collocation_definitions(phrase_id,definition_en,meaning_ko,difficulty,practicality)
  SELECT id,'Approval or authority to perform an action.','~할 허가',32,83 FROM public.collocation_phrases WHERE phrase='permission to'
  ON CONFLICT (phrase_id) DO NOTHING;
INSERT INTO public.collocation_examples(phrase_id,sentence_en,translation_ko)
  SELECT id,'They received permission to leave early.','그들은 일찍 떠나도 된다는 허락을 받았다.' FROM public.collocation_phrases WHERE phrase='permission to'
  ON CONFLICT (phrase_id,sentence_en) DO NOTHING;
INSERT INTO public.collocation_definitions(phrase_id,definition_en,meaning_ko,difficulty,practicality)
  SELECT id,'Approval granted by a person or organization.','~로부터 받은 허가',34,76 FROM public.collocation_phrases WHERE phrase='permission from'
  ON CONFLICT (phrase_id) DO NOTHING;
INSERT INTO public.collocation_examples(phrase_id,sentence_en,translation_ko)
  SELECT id,'You need permission from the owner.','소유자의 허가가 필요하다.' FROM public.collocation_phrases WHERE phrase='permission from'
  ON CONFLICT (phrase_id,sentence_en) DO NOTHING;
INSERT INTO public.collocation_definitions(phrase_id,definition_en,meaning_ko,difficulty,practicality)
  SELECT id,'Approval given for a purpose, activity or person.','~에 대한 허가',35,76 FROM public.collocation_phrases WHERE phrase='permission for'
  ON CONFLICT (phrase_id) DO NOTHING;
INSERT INTO public.collocation_examples(phrase_id,sentence_en,translation_ko)
  SELECT id,'The permit gives permission for limited access.','그 허가증은 제한적 접근을 허용한다.' FROM public.collocation_phrases WHERE phrase='permission for'
  ON CONFLICT (phrase_id,sentence_en) DO NOTHING;
INSERT INTO public.collocation_definitions(phrase_id,definition_en,meaning_ko,difficulty,practicality)
  SELECT id,'Provided that approval has been given.','허가를 받고',30,70 FROM public.collocation_phrases WHERE phrase='with permission'
  ON CONFLICT (phrase_id) DO NOTHING;
INSERT INTO public.collocation_examples(phrase_id,sentence_en,translation_ko)
  SELECT id,'Photos may be shared with permission.','사진은 허가를 받으면 공유할 수 있다.' FROM public.collocation_phrases WHERE phrase='with permission'
  ON CONFLICT (phrase_id,sentence_en) DO NOTHING;
COMMIT;
