<?
function send_mail_author($mail, $problem_id)
{
    extract(vars());
    $subject = "Setter Error in your quiz";

    d($mail, mail2);
    $user = $dbc->Users->get_by_email($mail);
    $message = "
        Dear $user[name],

        Your quiz $problem_id has repeatedly failed to compile. Please check all the requirements in the github.com/jutge-org/quizzes-toolkit documentation. If the problem persists feel free to ask for help at contact@jutge.org.

            With best regards,

        The Jutge.org Team
    ";
    sendmail($cfg->config[identity][email], $mail, $subject, $message);
}

function doraemon_panel()
{
    $sign = veredict_sign('SE');
    return "
        <div class='panel panel-default'>
            <div class='panel-heading'>
                Setter Error
            </div>
            <div class='panel-body'>
                <table>
                    <tr>
                        <td>
                            $sign
                        </td>
                        <td>
                            <table class='result-table'>
                                &nbsp; There was a problem creating this Quiz. Please try again later.
                            </table>
                        </td>
                    </tr>
                </table>
            </div>
        </div>
    ";
}

function take_quiz_page($problem_id)
{
    extract(vars());

    check_not_guest();
    check_not_supervisor();

    $problem = $dbc->FullProblems->get($problem_id);
    check_access_to_problem($problem);
    check_is_quiz($problem);

    // check if there exists open submissions for this quiz
    if ($grd->exam()) {
        $subs = $dbc->Submissions->get_open_submissions_exam($problem[problem_id], $env->ide[user_id], $env->exa);
    } else $subs = $dbc->Submissions->get_open_submissions($problem[problem_id], $env->ide[user_id]);
    if (sizeof($subs) > 1 and !$grd->administrator()) {
        $pag->msg("You already have open submissions for this quiz. Please complete these submissions before retaking the quiz.", danger);
        return submissions_page($problem[problem_id]);
    }
    if (sizeof($subs) == 1 and !$grd->administrator()) {
        $pag->msg("You already have an open submission for this quiz. Redirecting you to submission {$subs[0]}.", danger);
        return submissions_details_page($problem[problem_id], $subs[0]);
    }


    $user = $env->ide;
    $quiz = read_yml("$cfg->dat/new-problems/$problem[problem_nm]/$problem[language_id]/quiz.pbm/quiz.yml");

    // save submission
    if ($grd->exam()) {
        $exam_submission_id = $dbc->Submissions->get_new_exam_id($user[user_id], $problem[problem_nm], $env->exa[exam_id]);
        $exam_id = $env->exa[exam_id];
    }
    $submission = array(
        user_id            => $user[user_id],
        problem_id         => $problem_id,
        submission_id      => $dbc->Submissions->get_new_id($user[user_id], $problem[problem_nm]),
        exam_submission_id => $exam_submission_id,
        exam_id            => $exam_id,
        compiler_id        => Quiz,
        state              => open,
        time_in            => current_time(),
        veredict           => SC,
        score              => "Open",
        ip                 => $_SERVER[REMOTE_ADDR],
    );
    $submission = $dbc->Submissions->insert($submission);



    // DONE: Fer n intents i comitejar quan surt bé i sino ensenyar un error simpatic
    /* TBD: treure l'email del profe d'algun lloc (AbstractProblems o problem.yml) i si hi és
enviar un mail amb el problema i la seed i el diagnostic (hi un funcion mail de php/Util...)  */
    $path = "$cfg->dat/submissions/{$user[user_id][-1]}/$user[user_id]/$problem[problem_id]/$submission[submission_id]";
    mkdir($path, 0777, true);
    $intents = 0;
    $ok = false;
    while (!$ok and $intents < 12) {


        $seed = rand();
        // sembla que cal un chmod 666 /var/run/docker.sock perquè funcioni el docker des de la web
        // no sé si cal el LANG=en_US.UTF-8 (abans calia) però no fa mal
        d($cfg->bin);
        $cmd = "(cd $cfg->dat/new-problems/$problem[problem_nm]/$problem[language_id]/quiz.pbm  ; $cfg->bin/phpenv jutge-run jutge-make-quiz $seed > $path/quiz.json 2> $path/errors.txt; echo $seed >$path/seed.txt)";
        `$cmd`;

        if (filesize("$path/errors.txt") == 0) {
            //tot bé
            $ok = true;
        } else ++$intents;
    }
    if (!$ok) {
        $pag->main .= doraemon_panel();
        $pag->title = "$problem[title]";
        //d(file_get_contents("$path/errors.txt"), "error");
        $mail = $dbc->AbstractProblems->get_mail_author(substr($problem_id, 0, 6));
        d($mail, mail);
        send_mail_author($mail, $problem_id);
        return;
    }
    $fig_dir = "/problems/$problem[problem_id]/quiz/figures";
    `perl -p -i -e 's|FIG_DIR|$fig_dir|g' $path/quiz.json `;
    // don't forget the commit
    $dbc->commit();
    // jump to the submission page, which will show the open test
    $submission_id = $submission[submission_id];
    if ($grd->exam()) $submission_id = $submission[exam_submission_id];


    redirect("/problems/$problem_id/submissions/$submission_id");
}






function submit_quiz_page($problem_id, $submission_id)
{
    extract(vars());

    $now = current_time();

    check_not_guest();
    check_not_supervisor();

    $problem = $dbc->FullProblems->get($problem_id);
    check_access_to_problem($problem);
    check_is_quiz($problem);
    if ($grd->exam()) {
        $submission = $dbc->Submissions->get_by_exam_key($env->ide[user_id], $problem_id, $submission_id, $env->exa[exam_id]);
    } else $submission = $dbc->Submissions->get_by_key($env->ide[user_id], $problem_id, $submission_id);
    check_access_to_submission($problem, $submission);

    if ($submission[state] != open) throw new CustomException("This quiz submission has already been submitted");


    if ($submission[exam_id] && ($submission[exam_id] != $env->exa[exam_id])) {
        throw new CustomException("This quiz submission should be submitted in an exam/contest.");
        return;
    }

    $user = $env->ide;
    $path = "$cfg->dat/submissions/{$user[user_id][-1]}/$user[user_id]/$problem[problem_id]/$submission[submission_id]";
    $quiz = read_json("$path/quiz.json");

    update_quiz($quiz, $_POST);
    $score = $quiz[score];
    d(json_encode($quiz, JSON_PRETTY_PRINT));

    $submission[annotation] = htmlspecialchars($_POST[annotation]);
    $submission[score] = $score;
    $submission[state] = done;
    $submission[time_out] = $now;

    if ($score == 100) {
        $submission[veredict] = AC;
        $submission[score] = null;
    } else if ($score == 0) {
        $submission[veredict] = WA;
        $submission[score] = null;
    } else $submission[veredict] = SC;

    $dbc->Submissions->update($submission);
    $dbc->commit();

    $path = "$cfg->dat/corrections/{$user[user_id][-1]}/$user[user_id]/$problem[problem_id]/$submission[submission_id]";
    mkdir($path, 0777, true);
    write_json("$path/quiz.json", $quiz);

    // check for awards
    Awards::process_submission($submission, $user);
    $dbc->commit();

    // jump to the submission page, which will show the results of the test
    redirect("/problems/$problem_id/submissions/$submission_id");
}



function statement_quiz($problem)
{
    extract(vars());

    $submissions = get_submissions($problem);
    $quiz = read_yml("$cfg->dat/new-problems/$problem[problem_nm]/$problem[language_id]/quiz.pbm/quiz.yml");

    $the_deprecation_panel = build_deprecation_panel($problem);
    $the_unchecked_panel   = build_unchecked_panel($problem);
    $the_status_panel      = build_status_panel($problem, $submissions);
    $the_submit_panel      = build_take_quiz_panel($problem);
    $the_statement_panel   = build_statement_quiz($quiz);
    $the_information_panel = build_information_panel($problem);
    $the_admin_files_panel = build_admin_files_panel($problem);
    $the_quiz_files_panel  = build_quiz_files_panel($problem, $quiz);

    $pag->main .= "
        $the_deprecation_panel
        $the_unchecked_panel_nono

        <div class='row equal'>
            <div class='col-sm-6'>
                $the_status_panel
            </div>
            <div class='col-sm-6'>
                $the_submit_panel
            </div>
        </div>

        $the_statement_panel
        $the_information_panel
        $the_admin_files_panel
        $the_quiz_files_panel
    ";

    $pag->use_mathjax = true;
}




function submission_quiz_open($problem, $submission)
{
    extract(vars());

    $user = $env->ide;
    $path = "$cfg->dat/submissions/{$user[user_id][-1]}/$user[user_id]/$problem[problem_id]/$submission[submission_id]";
    $quiz = json_decode(file_get_contents("$path/quiz.json"), true);

    $the_deprecation_panel       = build_deprecation_panel($problem);
    $the_unchecked_panel         = build_unchecked_panel($problem);
    $the_submit_panel            = build_take_quiz_panel($problem);
    $the_statement_panel         = build_statement_quiz($quiz);
    $the_questions_panels        = build_questions_panels($problem, $submission, $quiz);
    $the_quiz_submit_panel       = build_submit_quiz_panel($problem, $submission);
    $the_quiz_admin_open_panels  = build_quiz_admin_open_panels($path);

    $submission_id = $submission[submission_id];
    if ($grd->exam()) $submission_id = $submission[exam_submission_id];

    $pag->main .= "
        $the_deprecation_panel
        $the_unchecked_panel_panel

        <form class='form' role='form' id='quiz-form' method='post' action='/problems/$problem[problem_id]/submissions/$submission_id/submit-quiz' onsubmit='return confirm(\"Are you sure you want to submit your solution to the quiz?\");' >

            <div class='row equal'>
                <div class='col-sm-6'>
                    $the_quiz_submission_panel
                </div>
                <div class='col-sm-6'>
                </div>
            </div>

            $the_statement_panel
            $the_questions_panels

            <div class='row equal'>
                <div class='col-sm-6'>
                </div>
                <div class='col-sm-6'>
                    $the_quiz_submit_panel
                </div>
            </div>

            $the_quiz_admin_open_panels

        </form>
    ";
}



function submission_quiz_done($problem, $submission)
{
    extract(vars());

    $user = $env->ide;
    $path = "$cfg->dat/corrections/{$user[user_id][-1]}/$user[user_id]/$problem[problem_id]/$submission[submission_id]";
    d($path);
    $quiz = read_json("$path/quiz.json");

    d($quiz);

    $compiler = $dbc->Compilers->get($submission[compiler_id]);

    $the_deprecation_panel       = build_deprecation_panel($problem);
    $the_unchecked_panel         = build_unchecked_panel($problem);
    $the_certificate_panel       = build_certificate_panel($problem, $submission);
    $the_submission_admin_panels = build_submission_admin_panels($problem, $submission);
    $the_submission_panel        = build_submission_panel($problem, $submission, $compiler, null);
    $the_award_panel             = build_award_panel($submission);
    $the_statement_panel         = build_statement_quiz($quiz);
    $the_submit_panel            = build_take_quiz_panel($problem);
    $the_answers_panels          = build_answers_panels($problem, $submission, $quiz);

    $pag->main .= "
        $the_deprecation_panel
        $the_unchecked_panel_panel

        <div class='row equal'>
            <div class='col-sm-6'>
                $the_submission_panel
            </div>
            <div class='col-sm-6'>
                $the_submit_panel
            </div>
        </div>

        $the_statement_panel
        $the_award_panel
        $the_answers_panels
        $the_certificate_panel_nono

        $the_submission_admin_panels
    ";
}




function submissions_quiz($problem)
{
    extract(vars());

    $submissions = get_submissions($problem);

    $the_deprecation_panel = build_deprecation_panel($problem);
    $the_unchecked_panel   = build_unchecked_panel($problem);
    $the_status_panel      = build_status_panel($problem, $submissions);
    $the_submit_panel      = build_take_quiz_panel($problem);
    $the_submissions_panel = build_submissions_panel($submissions);

    $pag->main .= "
        $the_deprecation_panel
        $the_unchecked_panel_nono

        <div class='row equal'>
            <div class='col-sm-6'>
                $the_status_panel
            </div>
            <div class='col-sm-6'>
                $the_submit_panel
            </div>
        </div>

        $the_submissions_panel
    ";
}



function build_statement_quiz($quiz)
{
    extract(vars());

    if (!$quiz[statement]) return "";

    $pag->md("quiz-statement", $quiz[statement]);

    return "
        <div class='panel panel-default'>
            <div class='panel-heading'>
                Statement
            </div>
            <div class='panel-body'>
                <div id='quiz-statement'>
                </div>
            </div>
        </div>
    ";
}



function build_submit_quiz_panel($problem, $submission)
{
    extract(vars());

    if ($env->exa && $env->exa['status'] != 'open') {
        $pag->main .= "
            <div class='alert alert-warning'>
                Not available now.
            </div>
        ";
        return;
    }



    $token_uid = csrf_token($env->ide[user_id]);
    $submission_id = $submission[submission_id];
    if ($grd->exam()) {
        $submission_id = $submission[exam_submission_id];
    }

    return "
        <div class='panel panel-default'>
            <div class='panel-heading'>
                Submission $submission_id
            </div>
            <div class='panel-body'>
                <div class='form-group'>
                    <div class='row'>
                        <div class='col-sm-12'>
                            <p>
                            <input type='input' name='annotation' class='form-control input-sm' placeholder='Some annotation' maxlength='60'>
                            </p>
                        </div>
                        <div class='col-sm-8'></div>
                        <div class='col-sm-4'>
                            <input name='token_uid' type='hidden' value='$token_uid' />
                            <button id='submit' name='submit' type='btn' class='btn btn-block btn-primary btn-sm rippler rippler-default'><i class='fa fa-send-o fa-fw'></i> &nbsp; Submit!</button>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    ";
}


function build_take_quiz_panel($problem)
{
    extract(vars());

    if ($grd->supervisor()) return "";
    if ($grd->guest()) return "";

    $exam = null;
    $token_uid = csrf_token($env->ide[user_id]);
    if ($grd->exam()) {
        $opens = $dbc->Submissions->get_open_submissions_exam($problem[problem_id], $env->ide[user_id], $env->exa);
    } else $opens = $dbc->Submissions->get_open_submissions($problem[problem_id], $env->ide[user_id]);
    if (sizeof($opens) == 1 and !$grd->administrator()) {
        return "
            <div class='panel panel-default'>
                <div class='panel-heading'>
                    Open submission!
                </div>
                <div class='panel-body'>
                        <div class='col-sm-8'>
                            Submission $opens[0] is open.
                        </div>
                        <div class='col-sm-4'>
                            <input name='token_uid' type='hidden' value='$token_uid' />
                            <a href='/problems/$problem[problem_id]/submissions/$opens[0]'><button id='submit' name='submit' type='btn' class='btn btn-block btn-primary btn-sm rippler rippler-default'><i class='fa fa-edit fa-fw'></i> &nbsp; Finish quiz</button></a>
                        </div>
                </div>
            </div>
        ";
    }
    if (sizeof($opens) > 1 and !$grd->administrator()) {
        $x = Numbers_Words::toWords(sizeof($opens));
        return "
            <div class='panel panel-default'>
                <div class='panel-heading'>
                    Open submissions!
                </div>
                <div class='panel-body'>
                    You already have $x open submissions for this test. Please
                    complete them.
                </div>
            </div>
        ";
    }


    if ($env->exa && $env->exa['status'] != 'open') {
        return "";
    }



    if (!can_submit()) {
        $the_submit = "<p>Submissions are currently disabled. Please try latter.</p>";
    } else {
        if (submission_limit_reached($env->ide, $exam)) {
            $the_submit = "<p>Maximum number of submissions reached. Please try later.</p>";
            $the_submit .= submission_limit_details($env->ide);
        } else {
            $the_submit = "
                <form class='form-horizontal' action='/problems/$problem[problem_id]/submissions/take-quiz' method='post' role='form' enctype='multipart/form-data'>

                    <div class='form-group'>
                        <div class='col-sm-8'>
                            Create a new submission to take the quiz.
                        </div>
                        <div class='col-sm-4'>
                            <input name='token_uid' type='hidden' value='$token_uid' />
                            <button id='submit' name='submit' type='btn' class='btn btn-block btn-primary btn-sm rippler rippler-default'><i class='fa fa-edit fa-fw'></i> &nbsp; Take quiz now!</button>
                        </div>
                    </div>
                </form>
            ";
        }
    }

    return "
        <div class='panel panel-default'>
            <div class='panel-heading'>
                New submission
            </div>
            <div class='panel-body'>
                $the_submit
            </div>
        </div>
    ";
}



function build_quiz_files_panel($problem, $quiz)
{
    extract(vars());

    if (! $grd->administrator()) return "";

    $the_panels = "";
    foreach ($quiz[questions] as $question) {
        $path = "$cfg->dat/new-problems/$problem[problem_nm]/$problem[language_id]/quiz.pbm/$question[file].py";
        if (file_exists($path)) {
            $heading = "<i class='fa fa-cogs fa-fw'></i> &nbsp; $question[file].py";
            $the_panels .= Skin::newlook_panel_with_program($heading, $path);
        }
        $path = "$cfg->dat/new-problems/$problem[problem_nm]/$problem[language_id]/quiz.pbm/$question[file].yml";
        if (file_exists($path)) {
            $heading = "<i class='fa fa-cogs fa-fw'></i> &nbsp; $question[file].yml";
            $the_panels .= Skin::newlook_panel_with_ymlfile($heading, $path);
        }
    }

    return $the_panels;
}



function build_quiz_admin_open_panels($path)
{
    extract(vars());

    if (! $grd->administrator()) return "";

    $heading = "<i class='fa fa-cogs fa-fw'></i> &nbsp; quiz.json";
    $the_panel = Skin::newlook_panel_with_program($heading, "$path/quiz.json");

    return $the_panel;
}



function build_questions_panels($problem, $submission, $quiz)
{
    extract(vars());

    $pag->use_mathjax = true;
    $pag->use_marked = true;
    add_markdown();

    $pag->ready .= "
        marked.setOptions({
            highlight: function (code) {
                return hljs.highlightAuto(code).value;
            },
            breaks: true,
            sanitize: true,
        });
    ";

    $the_questions = "";
    foreach ($quiz[questions] as $qid => $question) {
        if (sizeof($quiz[questions]) == 1) $the_questions .= build_question_panel($problem, $submission, $quiz[questions][$qid], -1);
        else $the_questions .= build_question_panel($problem, $submission, $quiz[questions][$qid], $qid);
    }
    return $the_questions;
}



function build_question_panel($problem, $submission, $question, $qid)
{
    extract(vars());
    $the_title = $question[title];
    $the_weight = $question[weight] ?? 1;
    if (!$question[q][hide_score]) {
        $the_score = $question[score] * $the_weight;
        $the_score = "$the_score points";
    }
    $the_question = $question[q][text];
    $type = $question[q][type];
    $the_nbr = $qid + 1;
    $the_heading = "$the_nbr. $the_title";

    if ($qid == -1) {
        $the_heading = "$the_title";
        $qid = 0;
    }
    $pag->md("text-$qid", $the_question);

    $func = "build_question_" . $type;

    if (function_exists($func)) {
        $html = $func($question, $qid);
    } else {
        $html = "
            <p class='alert alert-danger'>
                Setter Error: unknown type of quiz (<kbd>$type</kbd>).
            </p>
        ";
    }

    return "
        <div class='panel panel-default'>
            <div class='panel-heading'>
                    $the_heading
                <span class='pull-right'>
                    $the_score
                </span>
            </div>
            <div class='panel-body'>
                <div class='row vertical-line'>
                    <div class='col-md-6'>
                        <div id='text-$qid'>
                        </div>
                    </div>
                    <div class='col-md-6'>
                        $html
                    </div>
                </div>
            </div>
        </div>
    ";
}


function build_question_OpenQuestion($question, $qid, $answer = null)
{
    extract(vars());

    // !!! Ralu: Posar opcions per nombre de files, per nombre màxim de cars, de paraules?

    $the_placeholder = h($question[q][placeholder]);
    return "
        <p>
            <div class='form-group'>
                <textarea
                    data-provide='markdown'
                    data-hidden-buttons='cmdImage'
                    rows='8'
                    class='form-control'
                    name='answer-$qid'
                    id='openended-$qid'
                    placeholder='$the_placeholder'
                >$value</textarea>
            </div>
        </p>
    ";
}


function build_question_SingleChoice($question, $qid)
{
    extract(vars());

    foreach ($question[q][choices] as $choice) {
        $rid++;
        $the_radios .= "
            <div class='radio'>
                <label>
                    <input type='radio' name='answer-$qid' id='radio-$qid-$rid' value='$rid'>
                    <div id='quiz-$qid-$rid'>
                    </div>
                </label>
            </div>
        ";
        $pag->md("quiz-$qid-$rid", $choice[text]);
    }

    return "
        <div class='form-group'>
            $the_radios
        </div>
    ";
}



function build_question_MultipleChoice($question, $qid)
{
    extract(vars());

    foreach ($question[q][choices] as $choice) {
        $rid++;
        $the_checkboxes .= "
            <div class='checkbox'>
                <label>
                    <input type='checkbox' name='answer-{$qid}[]' id='checkbox-$qid-$rid' value='$rid'>
                    <div id='quiz-$qid-$rid'>
                    </div>
                </label>
            </div>
        ";
        $pag->md("quiz-$qid-$rid", $choice[text]);
    }

    return "
        <div class='form-group'>
            $the_checkboxes
        </div>
    ";
}



function build_question_FillIn($question, $qid)
{
    extract(vars());

    $replaces = "";
    $hacks = "";
    ksort($question[q][items]);
    foreach ($question[q][items] as $key => $val) {

        if ($val[options]) {

            shuffle($val[options]);
            $maxlength = 0;
            $options = "<option></option>";
            foreach ($val[options] as $o) {
                $options .= "<option>$o</option>";
                if (strlen($o) > $maxlength) $maxlength = strlen($o);
            }
            if ($val[maxlength]) $maxlength = $val[maxlength];
            $replaces .= "
                .replace(\"$key\", \"<select name='answer-$qid-$key' id='fillin-$qid-$key'  class='form-control input-sm'>$options</select>\")
            ";
            $w = $maxlength * 0.5 + 3;
            $hacks .= "
                \$('#fillin-$qid-$key').css('display', 'inline');
                \$('#fillin-$qid-$key').css('width', '{$w}em');
            ";
        } else {

            $replaces .= "
                .replace(\"$key\", \"<input name='answer-$qid-$key' maxlength='$val[maxlength]' placeholder='$placeholder' id='fillin-$qid-$key'  class='form-control input-sm'>\")
            ";
            $w = $val[maxlength] * 0.5 + 3;
            $hacks .= "
                \$('#fillin-$qid-$key').css('display', 'inline');
                \$('#fillin-$qid-$key').css('width', '{$w}em');
            ";
        }

        $correct .= $key . " " . $val[correct] . "<br/>";
    }

    $json = json_encode($question[q][context]);
    $pag->use_markdown = true;
    $pag->ready .= "
        \$('#fillin-$qid').html(jmarked($json)$replaces);
        $hacks
    ";

    return "
        <div id='fillin-$qid'>
        </div>
    ";
}


function build_question_Ordering($question, $qid)
{
    extract(vars());

    $pag->ready .= "

        var items_$qid = document.getElementById('items_$qid');
        var sortable_items_$qid = Sortable.create(items_$qid, {
            group: {
                name: 'advanced',
                pull: false,
                put: false
            },
            onUpdate: update_$qid
        });

        update_$qid();
    ";

    $pag->javascript .= "

        function update_$qid () {
            var items = [];
            $('.myitem-$qid li').each(function() {
                items.push($(this).text().trim())
            });
            $('#answer-$qid').val(items.join(','));
        }

    ";

    $pag->use_sortable = true;

    $the_items = "";
    $lid = 0;

    foreach ($question[q][items_rand] as $choice) {
        $lid++;
        $the_items .= "
            <li class='list-group-item'>
                $choice
            </li>
        ";
    }

    return "
        <div class='panel panel-default'>
            <div class='panel-heading'>
                {$question[q][label]}
            </div>
            <ul id='items_$qid' class='list-group myitem-$qid'>
                $the_items
            </ul>
        </div>
        <input id='answer-$qid' name='answer-$qid' type='hidden' value='' />
    ";
}



function build_question_Matching($question, $qid)
{
    extract(vars());

    $pag->ready .= "

        var left_$qid = document.getElementById('left_$qid');
        var sortable_left_$qid = Sortable.create(left_$qid, {
            group: {
                name: 'advanced',
                pull: false,
                put: false
            },
            onUpdate: update_$qid,
        });

        var right_$qid = document.getElementById('right_$qid');
        var sortable_right_$qid = Sortable.create(right_$qid, {
            group: {
                name: 'advanced',
                pull: false,
                put: false
            },
            onUpdate: update_$qid,
        });

        update_$qid();
    ";

    $pag->javascript .= "

        function update_$qid () {
            var lefts = [];
            $('.myleft-$qid li').each(function() {
                lefts.push($(this).text().trim())
            });
            var rights = [];
            $('.myright-$qid li').each(function() {
                rights.push($(this).text().trim())
            });
            $('#answer-$qid').val(lefts.join(',') + ';' + rights.join(','));
        }

    ";
    //TODO this fails when item text contains ','

    $pag->use_sortable = true;

    $the_lefts = "";
    $lid = 0;
    foreach ($question[q][left_rand] as $choice) {
        $lid++;
        $the_lefts .= "
            <li class='list-group-item'>
                $choice
            </li>
        ";
    }

    $the_rights = "";
    $rid = 0;
    foreach ($question[q][right_rand] as $choice) {
        $rid++;
        $the_rights .= "
            <li class='list-group-item'>
                $choice
            </li>
        ";
    }

    return "
        <div class='row'>
            <div class='col-md-6'>
                <div class='panel panel-default'>
                    <div class='panel-heading'>
                        {$question[q][labels][0]}
                    </div>
                    <ul id='left_$qid' class='list-group myleft-$qid'>
                        $the_lefts
                    </ul>
                </div>
            </div>
            <div class='col-md-6'>
                <div class='panel panel-default'>
                    <div class='panel-heading'>
                        {$question[q][labels][1]}
                    </div>
                    <ul id='right_$qid' class='list-group myright-$qid'>
                        $the_rights
                    </ul>
                </div>
            </div>
        </div>
        <input id='answer-$qid' name='answer-$qid' type='hidden' value='' />
    ";
}






function build_answers_panels($problem, $submission, $quiz)
{
    extract(vars());

    $pag->use_mathjax = true;
    $pag->use_marked = true;
    add_markdown();

    $pag->ready .= "
        marked.setOptions({
            highlight: function (code) {
                return hljs.highlightAuto(code).value;
            },
            breaks: true,
            sanitize: true,
        });
    ";

    $the_questions = "";
    foreach ($quiz[questions] as $qid => $question) {
        if (sizeof($quiz[questions]) == 1) $the_questions .= build_answer_panel($problem, $submission, $quiz[questions][$qid], -1);
        else $the_questions .= build_answer_panel($problem, $submission, $quiz[questions][$qid], $qid);
    }
    return $the_questions;
}



// *************************************************************************************************
// les funcion d'aquí en endavant s'han de refer
// *************************************************************************************************


function build_answer_panel($problem, $submission, $question, $qid)
{
    extract(vars());

    $the_title = $question[title];
    $the_nbr = $qid + 1;
    $the_heading = "$the_nbr. $the_title";

    if ($qid == -1) {
        $the_heading = "$the_title";
        $qid = 0;
    }
    $the_weight = $question[weight] ?? 1;

    if (!$question[q][hide_score]) {
        $the_score = $question[a][score] * $the_weight ?? 0;
        if ($the_score) {
            $the_score = "
                <div class='label label-success'>$the_score points</div>
            ";
        } else {
            $the_score = "
                <div class='label label-danger'>$the_score points</div>
            ";
        }
    }

    $the_question = $question[q][text];
    $type = $question[q][type];

    $pag->md("text-$qid", $the_question);

    $func = "build_answer_" . $type;

    if (function_exists($func)) {
        $html = $func($question, $qid);
    } else {
        $html = "
            <p class='alert alert-danger'>
                Setter Error: unknown type of quiz (<kbd>$type</kbd>).
            </p>
        ";
    }

    return "
        <div class='panel panel-default'>
            <div class='panel-heading'>
                    $the_heading
                <span class='pull-right'>
                    $the_score
                </span>
            </div>
            <div class='panel-body'>
                <div class='row vertical-line'>
                    <div class='col-md-6'>
                        <div id='text-$qid'>
                        </div>
                    </div>
                    <div class='col-md-6'>
                        $html
                    </div>
                </div>
            </div>
        </div>
    ";
}


function build_answer_OpenQuestion($question, $qid, $answer = null)
{
    extract(vars());

    $a = $question[a][answer];
    if (! $a) $a = "No answer given";

    $pag->md("openended-$qid", $a);

    return "
        <p>
            <div class='form-group'>
                <div id='openended-$qid'>
                </div>
            </div>
        </p>
    ";
}


function build_answer_SingleChoice($question, $qid)
{
    extract(vars());

    foreach ($question[q][choices] as $choice) {
        $rid++;
        $hint = "";

        if ($rid == $question[a][answer]) {
            $checked = "checked='checked'";
            if ($choice[hint]) {
                $hint = "
                    <hr>
                    <p>$choice[hint]</p>
                ";
            }
        } else {
            $checked = "";
        }

        $the_radios .= "
            <div class='radio'>
                <label>
                    <input type='radio' name='answer-$qid' id='radio-$qid-$rid' value='$rid' disabled='disabled' $checked>
                    <div id='quiz-$qid-$rid'>
                    </div>
                </label>
            </div>
        ";
        $pag->md("quiz-$qid-$rid", $choice[text]);
    }

    return "
        <div class='form-group' readonly='true'>
            $the_radios
        </div>
    ";
}



function build_answer_MultipleChoice($question, $qid)
{
    extract(vars());

    foreach ($question[q][choices] as $choice) {
        $rid++;

        if (in_array($rid, $question[a][answer])) {
            $checked = "checked='checked'";
        } else {
            $checked = "";
        }

        $the_checkboxes .= "
            <div class='checkbox'>
                <label>
                    <input type='checkbox' name='answer-{$qid}[]' id='checkbox-$qid-$rid' value='$rid' $checked disabled>
                    <div id='quiz-$qid-$rid'>
                    </div>
                </label>
            </div>
        ";
        $pag->md("quiz-$qid-$rid", $choice[text]);
    }

    return "
        <div class='form-group' readonly>
            $the_checkboxes
        </div>
    ";
}



function build_answer_FillIn($question, $qid)
{
    extract(vars());

    $replaces = "";
    $hacks = "";
    ksort($question[q][items]);
    foreach ($question[q][items] as $key => $val) {

        $value = h($question[a][answer][$key]);
        if ($value == "") $value = " ? ? ? ? ";

        if ($question[a][answer][$key] == $question[a][corrects][$key]) $label = "success";
        else $label = "danger";

        $replaces .= "
                .replace(\"$key\", \"<span class='label label-$label' id='fillin-$qid-$key'>$value</span>\")
            ";
        $w = $val[maxlength] * 0.5 + 3;
        $hacks .= "
                //\$('#fillin-$qid-$key').css('display', 'inline');
                //\$('#fillin-$qid-$key').css('width', '{$w}em');
                \$('#fillin-$qid-$key').css('font-weight', 'normal');
                \$('#fillin-$qid-$key').css('font-size', '14px');
                //\$('#fillin-$qid-$key').css('color', '$color');
                //\$('#fillin-$qid-$key').css('padding', '4px');
            ";


        $correct .= $key . " " . $val[correct] . "<br/>";
    }

    $json = json_encode($question[q][context]);
    $pag->use_markdown = true;
    $pag->ready .= "
        \$('#fillin-$qid').html(jmarked($json)$replaces);
        $hacks
    ";

    return "
        <div id='fillin-$qid'>
        </div>
    ";
}


function build_answer_Ordering($question, $qid)
{
    extract(vars());

    foreach ($question[a][answer] as $choice) {
        $the_items .= "
            <li class='list-group-item'>
                $choice
            </li>
        ";
    }

    return "
        <div class='panel panel-default'>
            <div class='panel-heading'>
                {$question[q][label]}
            </div>
            <ul id='items_$qid' class='list-group myitem-$qid'>
                $the_items
            </ul>
        </div>
    ";
}



function build_answer_Matching($question, $qid)
{
    extract(vars());

    foreach ($question[a][answer] as $left => $right) {
        $label = "danger";
        if ($question[a][corrects][$left] == $right) $label = "success";

        $the_lefts .= "
            <li class='list-group-item'>
                <div class='label label-$label'>$left</div>
            </li>
        ";
        $the_rights .= "
            <li class='list-group-item'>
                <div class='label label-$label'>$right</div>
            </li>
        ";
    }

    return "
        <div class='row'>
            <div class='col-md-6'>
                <div class='panel panel-default'>
                    <div class='panel-heading'>
                        {$question[q][labels][0]}
                    </div>
                    <ul id='left_$qid' class='list-group myleft-$qid'>
                        $the_lefts
                    </ul>
                </div>
            </div>
            <div class='col-md-6'>
                <div class='panel panel-default'>
                    <div class='panel-heading'>
                        {$question[q][labels][1]}
                    </div>
                    <ul id='right_$qid' class='list-group myright-$qid'>
                        $the_rights
                    </ul>
                </div>
            </div>
        </div>
    ";
}









// *************************************************************************************************
// *************************************************************************************************


function update_quiz(&$quiz, $post)
{
    $quiz[post] = $_POST;
    $score = 0;
    foreach ($quiz[questions] as $qid => &$question) {
        $question[a] = array();
        $type = $question[q][type];
        $func = "update_quiz_" . $type;
        if (function_exists($func)) {
            $func($question, $qid, $post, $quiz[questions][$qid][q]);
            $question[a][score] = $question[a][correct] ? $question[score] : 0;
            $score += $question[a][score];
        }
    }
    $quiz[score] = $score;
}

// These functions get the $qori as the original question, passed
// by copy, because passing the as &$question by reference makes
// isset and ?? not working. Bravo PHP! :-)


function update_quiz_OpenQuestion(&$question, $qid, $post, $qori)
{
    $answer = $post["answer-$qid"] ?? "";
    $question[a][answer] = $answer;
    $question[a][correct] = $answer != "";
}


function update_quiz_SingleChoice(&$question, $qid, $post, $qori)
{
    $answer = $post["answer-$qid"] ?? 0;
    $question[a][answer] = $answer;
    $question[a][correct] = $qori[choices][$answer - 1][correct] ?? false;
}


function update_quiz_MultipleChoice(&$question, $qid, $post, $qori)
{
    $answer = $post["answer-$qid"] ?? array();
    $question[a][answer] = $answer;
    $corrects = array();
    foreach ($qori[choices] as $choice) {
        ++$rid;
        if ($choice[correct] ?? false) $corrects[] = $rid;
    }
    sort($answer);
    sort($corrects);
    if ($question[q]["partial_answer"]) {
        $question[a][correct] = !array_diff($answer, $corrects);
        if ($question[a][correct])
            $question[score] = floor($question[score] / count($corrects) * count($answer));
    } else {
        $question[a][correct] = $answer == $corrects;
    }
}


function update_quiz_FillIn(&$question, $qid, $post, $qori)
{
    $answer = array();
    $corrects = array();

    foreach ($qori[items] as $item => $data) {
        $answer[$item] = $post["answer-$qid-$item"] ?? null;
        $corrects[$item] = (string)$data[correct];
        if ($data[ignorecase] ?? false) {
            $answer[$item] = strtolower($answer[$item]);
            $corrects[$item] = strtolower($corrects[$item]);
        }
        if ($data[trim] ?? true) {
            $answer[$item] = trim($answer[$item]);
            $corrects[$item] = trim($corrects[$item]);
        }
    }
    ksort($answer);
    ksort($corrects);
    if ($question[q]["partial_answer"]) {
        $count = 0;
        foreach ($answer as $item => $value) {
            if ($corrects[$item] == $value) ++$count;
        }
        $question[a][correct] = $count != 0;
        if ($question[a][correct])
            $question[score] = floor($question[score] / count($corrects) * $count);
    } else {
        $question[a][correct] = $answer === $corrects;
    }
    $question[a][answer] = $answer;
    $question[a][corrects] = $corrects;
}


function update_quiz_Ordering(&$question, $qid, $post, $qori)
{
    $answer = explode(",", $post["answer-$qid"] ?? "");
    $corrects = $qori[items];
    $question[a][answer] = $answer;
    $question[a][correct] = $answer === $corrects;
}


function update_quiz_Matching(&$question, $qid, $post, $qori)
{
    list($answerL, $answerR) = explode(";", $post["answer-$qid"] ?? ";");
    $answerL = explode(",", $answerL);
    $answerR = explode(",", $answerR);
    $answer = array();
    for ($i = 0; $i < sizeof($answerL); $i++) {
        $answer[$answerL[$i]] = $answerR[$i];
    }
    $corrects = array();
    for ($i = 0; $i < sizeof($qori[left]); $i++) {
        $corrects[$qori[left][$i]] = $qori[right][$i];
    }
    ksort($answer);
    ksort($corrects);
    if ($question[q]["partial_answer"]) {
        $count = 0;
        foreach ($answer as $left => $right) {
            if ($corrects[$left] == $right)
                ++$count;
        }
        $question[a][correct] = $count != 0;
        if ($question[a][correct])
            $question[score] = floor($question[score] / count($corrects) * $count);
    } else $question[a][correct] = $answer === $corrects;
    $question[a][answer] = $answer;
    $question[a][corrects] = $corrects;
    //d($question[a][corrects], question_a_corr);//TBD NOT WORKING HELP
}
