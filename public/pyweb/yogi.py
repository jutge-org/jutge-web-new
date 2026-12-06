# Copyright 2022, Universitat Politècnica de Catalunya
#
# Licensed under the Apache License, Version 2.0 (the "License")
# you may not use this file except in compliance with the License.
# You may obtain a copy of the License at
#
# http: // www.apache.org/licenses/LICENSE-2.0
#
# Unless required by applicable law or agreed to in writing, software
# distributed under the License is distributed on an "AS IS" BASIS,
# WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
# See the License for the specific language governing permissions and
# limitations under the License.


"""
This is a mini version of the Yogi library, meant to be used with skulpt.
Simple typed interface to read input in Python
"""


version = '2.0.3.mini'
"""package version"""


try:
    EOFError
except NameError:
    class EOFError(Exception):
        pass


_pending = []
_eof = False


def _load_more():
    """Read the next input line and append its tokens to the buffer."""

    global _eof
    if _eof:
        return
    try:
        line = input()
    except Exception as err:
        if type(err).__name__ != 'EOFError':
            raise err
        _eof = True
        return
    _pending.extend(line.split())


def _check(t):
    """Check that the type t is valid."""

    if t not in [int, float, str]:
        raise TypeError


def _get():
    """Returns the next token in the input or None if eof."""

    while not _pending and not _eof:
        _load_more()
    if not _pending:
        return None
    return _pending.pop(0)


def read(t: type):
    """
    Returns the next token of the input interpreted as having type t.

    Raises EOFError if trying to read past the end of the input.
    Raises ValueError if the read token does not match the type t.
    Raises TypeError if t is not int, float or str.
    """

    _check(t)
    token = _get()
    if token is None:
        raise EOFError
    else:
        return t(token)  # might rise ValueError


def scan(t: type):
    """
    Returns the next token of the input interpreted as having type t.
    Returns None when trying to read past the end of the input
    or if the read token does not match the type t.

    Raises TypeError if t is not int, float or str.
    """

    _check(t)
    token = _get()
    if token is None:
        return None
    else:
        try:
            return t(token)
        except ValueError:
            return None


def tokens(t: type):
    """Returns an iterator over the tokens of the input."""

    _check(t)
    while True:
        token = _get()
        if token is None:
            break
        yield t(token)  # might rise ValueError