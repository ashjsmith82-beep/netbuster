<?php
// Fill in the Google "Web application" client ID. Visitors can't see this file's contents.
return [
  'google_client_id' => '',
  // Leave as is to keep scores in a file, or use MySQL: 'mysql:host=localhost;dbname=NAME;charset=utf8mb4'
  'db' => 'sqlite:' . __DIR__ . '/data/league.sqlite', 'db_user' => null, 'db_pass' => null,
];
