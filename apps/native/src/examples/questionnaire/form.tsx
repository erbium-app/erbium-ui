import {
  QuestionnaireActions,
  QuestionnaireChoice,
  QuestionnaireChoices,
  QuestionnaireForm,
  QuestionnaireNext,
  QuestionnairePrevious,
  QuestionnaireTitle,
  useQuestionnaireForm,
} from "@erbium/ui-native/components/questionnaire";

const items = [
  { name: "plan", required: true },
  { name: "days", required: true },
];

interface Answers {
  days: string[];
  plan: string;
}

const defaultValues: Answers = { days: [], plan: "" };

const Example = () => {
  const form = useQuestionnaireForm({ defaultValues });

  return (
    <QuestionnaireForm form={form} items={items}>
      <form.AppField name="plan">
        {(field) => (
          <field.QuestionnaireItem>
            <QuestionnaireTitle>Which plan fits you?</QuestionnaireTitle>
            <QuestionnaireChoices>
              <QuestionnaireChoice value="solo">Solo</QuestionnaireChoice>
              <QuestionnaireChoice value="team">Team</QuestionnaireChoice>
            </QuestionnaireChoices>
            <field.QuestionnaireError />
          </field.QuestionnaireItem>
        )}
      </form.AppField>
      <form.AppField
        name="days"
        validators={{
          onDynamic: ({ value }) =>
            value.length < 2 ? "Choose at least two days." : undefined,
        }}
      >
        {(field) => (
          <field.QuestionnaireItem>
            <QuestionnaireTitle>When can we call?</QuestionnaireTitle>
            <QuestionnaireChoices>
              <QuestionnaireChoice value="mon">Monday</QuestionnaireChoice>
              <QuestionnaireChoice value="wed">Wednesday</QuestionnaireChoice>
              <QuestionnaireChoice value="fri">Friday</QuestionnaireChoice>
            </QuestionnaireChoices>
            <field.QuestionnaireError />
          </field.QuestionnaireItem>
        )}
      </form.AppField>
      <QuestionnaireActions>
        <QuestionnairePrevious />
        <QuestionnaireNext />
      </QuestionnaireActions>
    </QuestionnaireForm>
  );
};

export default Example;
