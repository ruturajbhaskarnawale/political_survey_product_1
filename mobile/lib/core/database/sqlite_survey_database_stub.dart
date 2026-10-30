import 'survey_database_base.dart';

class SqliteSurveyDatabase extends InMemorySurveyDatabase {
  SqliteSurveyDatabase() : super();
  SqliteSurveyDatabase.inMemory() : super();
  SqliteSurveyDatabase.openFile(String path) : super();
}
