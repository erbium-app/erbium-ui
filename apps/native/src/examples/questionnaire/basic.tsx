import {
  Questionnaire,
  QuestionnaireActions,
  QuestionnaireChoice,
  QuestionnaireChoiceDescription,
  QuestionnaireChoices,
  QuestionnaireError,
  QuestionnaireInput,
  QuestionnaireItem,
  QuestionnaireNext,
  QuestionnairePrevious,
  QuestionnaireSkip,
  QuestionnaireStepIndicator,
  QuestionnaireTitle,
} from "@erbium/ui-native/components/questionnaire";

const items = [
  { name: "direction", required: true },
  { name: "tools" },
  { name: "detail", required: true },
];

const Example = () => (
  <Questionnaire items={items}>
    <QuestionnaireStepIndicator />
    <QuestionnaireItem name="direction">
      <QuestionnaireTitle>What should we build next?</QuestionnaireTitle>
      <QuestionnaireChoices>
        <QuestionnaireChoice value="search">
          Search
          <QuestionnaireChoiceDescription>
            Find any file or message.
          </QuestionnaireChoiceDescription>
        </QuestionnaireChoice>
        <QuestionnaireChoice value="sharing">
          Sharing
          <QuestionnaireChoiceDescription>
            Invite people with a link.
          </QuestionnaireChoiceDescription>
        </QuestionnaireChoice>
        <QuestionnaireInput
          aria-label="Another answer"
          placeholder="Another answer"
        />
      </QuestionnaireChoices>
      <QuestionnaireError />
    </QuestionnaireItem>
    <QuestionnaireItem multiple name="tools">
      <QuestionnaireTitle>Which tools do you use?</QuestionnaireTitle>
      <QuestionnaireChoices>
        <QuestionnaireChoice value="calendar">Calendar</QuestionnaireChoice>
        <QuestionnaireChoice value="email">Email</QuestionnaireChoice>
        <QuestionnaireChoice value="notes">Notes</QuestionnaireChoice>
      </QuestionnaireChoices>
      <QuestionnaireError />
    </QuestionnaireItem>
    <QuestionnaireItem name="detail">
      <QuestionnaireTitle>How soon do you need it?</QuestionnaireTitle>
      <QuestionnaireChoices>
        <QuestionnaireChoice value="now">This week</QuestionnaireChoice>
        <QuestionnaireChoice value="later">This quarter</QuestionnaireChoice>
      </QuestionnaireChoices>
      <QuestionnaireError />
    </QuestionnaireItem>
    <QuestionnaireActions>
      <QuestionnairePrevious />
      <QuestionnaireSkip />
      <QuestionnaireNext />
    </QuestionnaireActions>
  </Questionnaire>
);

export default Example;
